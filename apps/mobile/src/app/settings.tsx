import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Switch, Alert, Platform } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  Bell,
  MapPin,
  Ruler,
  Globe,
  Trash2,
  Info,
  ChevronRight,
  ExternalLink,
  RefreshCw,
  Shield,
  AlertTriangle,
  Moon,
  Sun,
  LayoutGrid,
  SlidersHorizontal,
} from 'lucide-react-native';
import { openURL } from 'expo-linking';
// ⚠️ DO NOT restore a static top-level import of react-native-google-mobile-ads here.
// A static import crashes the screen before React renders if the native module fails.
// Use dynamic import inside handlers instead (same pattern as _layout.tsx initAds).
import BottomNavBar from '@/components/BottomNavBar';
import RisingBubbles from '@/components/RisingBubbles';
import LogoBadge from '@/components/LogoBadge';
import { useSettings } from '@/utils/useSettings';
import { useTheme } from '@/utils/useTheme';
import { useAuth } from '@/utils/auth/useAuth';
import { authFetch } from '@/utils/auth/getSession';
import { useInAppPurchaseStore } from '@/utils/iap';
import { executeRestore } from '@/utils/iap/useInAppPurchase';
import {
  startBackgroundLocationTracking,
  stopBackgroundLocationTracking,
} from '@/utils/useLocation';

const UNDERWATER_BG = `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/67fc405a-0bd4-4a2a-b166-9ea82c079619.jpg`;
const PRO_BADGE_URL =
  `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/259f7140-6eba-462a-ac06-4668a8cd8a95.png`;

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { settings: toggles, toggle, setSetting, getSetting, getStringSetting } = useSettings();
  const { isDark, colors } = useTheme();
  const { auth } = useAuth();
  const tealLight = colors.teal;
  const cardBorder = colors.cardBorder;
  const { isSubscribed, setIsSubscribed } = useInAppPurchaseStore();

  const catchLogLayout = getStringSetting('catchLogLayout');
  const catchLogSortBy = getStringSetting('catchLogSortBy');
  const mapStyle = getStringSetting('mapStyle');

  const handleManageSubscription = () => {
    if (Platform.OS === 'android') {
      openURL(
        'https://play.google.com/store/account/subscriptions?sku=&package=com.createinc.a0d94811d4bed4c27812aa3eee4f367d1'
      );
    } else {
      openURL('https://apps.apple.com/account/subscriptions');
    }
  };

  const handleRestore = async () => {
    try {
      const result = await executeRestore(setIsSubscribed);
      if (result?.success) {
        Alert.alert('Restored!', 'Your Pro subscription has been restored.');
      } else {
        Alert.alert('Nothing to Restore', 'No previous purchase found for this account.');
      }
    } catch {
      Alert.alert('Error', 'Could not restore purchases. Please try again.');
    }
  };

  const handleClearHistory = () => {
    if (!auth?.user?.id) {
      Alert.alert('Sign In Required', 'You need to be signed in to clear your catch history.');
      return;
    }
    Alert.alert('Clear History', 'Delete all your catches? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete All',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await authFetch(
              `${process.env.EXPO_PUBLIC_APP_URL}/api/catches?userId=${auth.user.id}`,
              { method: 'DELETE' }
            );
            if (!res.ok) throw new Error(`Delete failed (${res.status})`);
            Alert.alert('Cleared', 'All your catches have been deleted.');
          } catch (e) {
            console.error('[Settings] clearHistory error:', e);
            Alert.alert('Error', 'Could not delete catches. Please try again.');
          }
        },
      },
    ]);
  };

  const subscriptionItem = isSubscribed
    ? {
        label: 'Manage Subscription',
        sub:
          Platform.OS === 'android'
            ? 'Upgrade, downgrade, or cancel on Google Play'
            : 'Upgrade, downgrade, or cancel in App Store',
        onPress: handleManageSubscription,
      }
    : {
        label: 'Upgrade to Pro',
        sub: 'Unlock all features with Reel-Smart Pro',
        onPress: () => router.push('/paywall' as any),
      };

  // ── Ad preferences handler — dynamic import to avoid launch crashes ──────
  // DO NOT hoist this to a static import (see _layout.tsx comment).
  const handleAdPreferences = async () => {
    if (Platform.OS === 'web') return;
    try {
      const { AdsConsent } = await import('react-native-google-mobile-ads');
      if (AdsConsent != null && typeof AdsConsent.showPrivacyOptionsForm === 'function') {
        await AdsConsent.showPrivacyOptionsForm();
      }
    } catch (e) {
      console.warn('[Settings] handleAdPreferences error (non-fatal):', e);
    }
  };

  const handleBackgroundTracking = async (currentValue: boolean) => {
    if (!currentValue) {
      // User is enabling background tracking
      Alert.alert(
        'Enable Background GPS Tracking?',
        'This allows Reel-Smart to continuously update your fishing map, log accurate GPS coordinates for each catch, and refresh nearby species data as you move to new fishing spots — even when your phone is in your pocket.\n\nYou will be asked to grant "Always Allow" location permission.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Enable',
            onPress: async () => {
              try {
                const started = await startBackgroundLocationTracking();
                if (started) {
                  toggle('backgroundTracking');
                  Alert.alert(
                    'Background Tracking Enabled',
                    'Your fishing map and catch GPS tags will stay accurate even when the app is in the background.'
                  );
                } else {
                  Alert.alert(
                    'Permission Required',
                    'Background GPS tracking requires "Always Allow" location permission. You can enable it in your device Settings.'
                  );
                }
              } catch (e) {
                console.error('[Settings] handleBackgroundTracking error:', e);
                Alert.alert('Error', 'Could not enable background tracking. Please try again.');
              }
            },
          },
        ]
      );
    } else {
      // User is disabling background tracking
      try {
        await stopBackgroundLocationTracking();
        toggle('backgroundTracking');
      } catch (e) {
        console.error('[Settings] stopBackgroundTracking error:', e);
      }
    }
  };

  const handleReportAd = () => {
    Alert.alert(
      'Report Inappropriate Ads',
      'To report an ad:\n\n' +
        '1. Tap the AdChoices icon (ⓘ) on any ad\n' +
        '2. Select "Report this ad"\n' +
        '3. Follow the on-screen instructions\n\n' +
        'You can also contact us at support@reel-smart.com with a screenshot.',
      [{ text: 'OK' }]
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {isDark && (
        <>
          <Image
            source={{ uri: UNDERWATER_BG }}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            contentFit="cover"
            cachePolicy="memory-disk"
            pointerEvents="none"
          />
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(4, 11, 28, 0.52)',
            }}
            pointerEvents="none"
          />
          <RisingBubbles />
        </>
      )}

      {/* Header */}
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <LogoBadge size={70} />
        </View>
        <Text
          style={{
            color: colors.text,
            fontSize: 26,
            fontWeight: '800',
            marginTop: 16,
            textShadowColor: isDark ? 'rgba(0,0,0,0.5)' : 'transparent',
            textShadowOffset: { width: 0, height: 1 },
            textShadowRadius: 4,
          }}
        >
          Settings
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 90 }}
      >
        {/* ── Subscription ── */}
        <SectionLabel label="Subscription" teal={tealLight} />
        <SettingsCard
          bg={isDark ? 'rgba(8,20,45,0.68)' : 'rgba(255,255,255,0.97)'}
          border={cardBorder}
        >
          <LinkRow
            icon={
              <Image
                source={{ uri: PRO_BADGE_URL }}
                style={{ width: 20, height: 20 }}
                contentFit="contain"
              />
            }
            label={subscriptionItem.label}
            sub={subscriptionItem.sub}
            onPress={subscriptionItem.onPress}
            showDivider
            textColor={colors.text}
            mutedColor={colors.textMuted}
            border={cardBorder}
          />
          <LinkRow
            icon={<RefreshCw size={18} color="#94A3B8" />}
            label="Restore Purchases"
            sub="Recover a previous subscription"
            onPress={handleRestore}
            textColor={colors.text}
            mutedColor={colors.textMuted}
            border={cardBorder}
          />
        </SettingsCard>

        {/* ── Notifications ── */}
        <SectionLabel label="Notifications" teal={tealLight} />
        <SettingsCard
          bg={isDark ? 'rgba(8,20,45,0.68)' : 'rgba(255,255,255,0.97)'}
          border={cardBorder}
        >
          <ToggleRow
            icon={<Bell size={18} color="#A78BFA" />}
            label="Push Notifications"
            sub="Fishing tips and solunar alerts"
            value={!!toggles['notifications']}
            onToggle={() => toggle('notifications')}
            teal={tealLight}
            textColor={colors.text}
            mutedColor={colors.textMuted}
            border={cardBorder}
            switchOff={colors.switchTrackOff}
          />
        </SettingsCard>

        {/* ── Location & Map ── */}
        <SectionLabel label="Location & Map" teal={tealLight} />
        <SettingsCard
          bg={isDark ? 'rgba(8,20,45,0.68)' : 'rgba(255,255,255,0.97)'}
          border={cardBorder}
        >
          <ToggleRow
            icon={<MapPin size={18} color="#34D399" />}
            label="Location Services"
            sub="Required for nearby spots and water detection"
            value={!!toggles['location']}
            onToggle={() => toggle('location')}
            teal={tealLight}
            textColor={colors.text}
            mutedColor={colors.textMuted}
            border={cardBorder}
            switchOff={colors.switchTrackOff}
          />
          {/* Add Background GPS Tracking toggle row here - it should be in the Location section */}
          {/* Example pattern (adjust to match existing rows): */}
          <TouchableOpacity
            onPress={() => handleBackgroundTracking(getSetting('backgroundTracking'))}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 14,
              paddingHorizontal: 16,
              backgroundColor: colors.card,
              borderBottomWidth: 1,
              borderBottomColor: cardBorder,
            }}
          >
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                backgroundColor: isDark ? 'rgba(45,212,191,0.15)' : 'rgba(13,148,136,0.1)',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}
            >
              <MapPin size={18} color={tealLight} />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: '600',
                  color: colors.text,
                  marginBottom: 2,
                }}
              >
                Background GPS Tracking
              </Text>
              <Text style={{ fontSize: 12, color: colors.textMuted }}>
                Keep map and catches accurate while fishing
              </Text>
            </View>
            <Switch
              value={getSetting('backgroundTracking')}
              onValueChange={(v) => handleBackgroundTracking(v)}
              trackColor={{ false: colors.cardBorder, true: tealLight }}
              thumbColor={getSetting('backgroundTracking') ? '#FFFFFF' : colors.cardBorder}
            />
          </TouchableOpacity>
        </SettingsCard>

        {/* ── Display ── */}
        <SectionLabel label="Display" teal={tealLight} />
        <SettingsCard
          bg={isDark ? 'rgba(8,20,45,0.68)' : 'rgba(255,255,255,0.97)'}
          border={cardBorder}
        >
          <ToggleRow
            icon={isDark ? <Moon size={18} color="#A78BFA" /> : <Sun size={18} color="#F59E0B" />}
            label="Light Mode"
            sub={isDark ? 'Switch to a bright, light interface' : 'Currently in light mode'}
            value={!!toggles['lightMode']}
            onToggle={() => toggle('lightMode')}
            showDivider
            teal={tealLight}
            textColor={colors.text}
            mutedColor={colors.textMuted}
            border={cardBorder}
            switchOff={colors.switchTrackOff}
          />
          <ToggleRow
            icon={<Ruler size={18} color="#38BDF8" />}
            label="Metric Units"
            sub="Switch from inches/lbs to cm/kg"
            value={!!toggles['metricUnits']}
            onToggle={() => toggle('metricUnits')}
            teal={tealLight}
            textColor={colors.text}
            mutedColor={colors.textMuted}
            border={cardBorder}
            switchOff={colors.switchTrackOff}
          />
        </SettingsCard>

        {/* ── Catch Log ── */}
        <SectionLabel label="Catch Log" teal={tealLight} />
        <SettingsCard
          bg={isDark ? 'rgba(8,20,45,0.68)' : 'rgba(255,255,255,0.97)'}
          border={cardBorder}
        >
          <SegmentRow
            icon={<LayoutGrid size={18} color={tealLight} />}
            label="Layout"
            sub="How catches are displayed"
            options={[
              { value: 'list', label: '☰ List' },
              { value: 'grid', label: '⊞ Grid' },
            ]}
            selected={catchLogLayout}
            onSelect={(v) => setSetting('catchLogLayout', v)}
            showDivider
            teal={tealLight}
            textColor={colors.text}
            mutedColor={colors.textMuted}
            border={cardBorder}
            isDark={isDark}
          />
          <SegmentRow
            icon={<SlidersHorizontal size={18} color={tealLight} />}
            label="Sort By"
            sub="Default catch sort order"
            options={[
              { value: 'date', label: '📅 Date' },
              { value: 'species', label: '🐟 Species' },
              { value: 'weight', label: '⚖️ Weight' },
            ]}
            selected={catchLogSortBy}
            onSelect={(v) => setSetting('catchLogSortBy', v)}
            teal={tealLight}
            textColor={colors.text}
            mutedColor={colors.textMuted}
            border={cardBorder}
            isDark={isDark}
          />
        </SettingsCard>

        {/* ── Map Style ── */}
        <SectionLabel label="Map" teal={tealLight} />
        <SettingsCard
          bg={isDark ? 'rgba(8,20,45,0.68)' : 'rgba(255,255,255,0.97)'}
          border={cardBorder}
        >
          <SegmentRow
            icon={<MapPin size={18} color={tealLight} />}
            label="Map Style"
            sub="Visual style for the fishing map"
            options={[
              { value: 'standard', label: '🗺 Standard' },
              { value: 'satellite', label: '🛰 Satellite' },
              { value: 'hybrid', label: '🔀 Hybrid' },
            ]}
            selected={mapStyle}
            onSelect={(v) => setSetting('mapStyle', v)}
            teal={tealLight}
            textColor={colors.text}
            mutedColor={colors.textMuted}
            border={cardBorder}
            isDark={isDark}
          />
        </SettingsCard>

        {/* ── Data ── */}
        <SectionLabel label="Data" teal={tealLight} />
        <SettingsCard
          bg={isDark ? 'rgba(8,20,45,0.68)' : 'rgba(255,255,255,0.97)'}
          border={cardBorder}
        >
          <ToggleRow
            icon={<Globe size={18} color="#FCD34D" />}
            label="Auto-Save Catches"
            sub="Automatically save identified fish"
            value={!!toggles['autoSave']}
            onToggle={() => toggle('autoSave')}
            showDivider
            teal={tealLight}
            textColor={colors.text}
            mutedColor={colors.textMuted}
            border={cardBorder}
            switchOff={colors.switchTrackOff}
          />
          <LinkRow
            icon={<Trash2 size={18} color="#F87171" />}
            label="Clear Catch History"
            sub="Delete all logged catches permanently"
            onPress={handleClearHistory}
            danger
            textColor={colors.text}
            mutedColor={colors.textMuted}
            border={cardBorder}
          />
        </SettingsCard>

        {/* ── Privacy & Ads ── */}
        <SectionLabel label="Privacy & Ads" teal={tealLight} />
        <SettingsCard
          bg={isDark ? 'rgba(8,20,45,0.68)' : 'rgba(255,255,255,0.97)'}
          border={cardBorder}
        >
          <LinkRow
            icon={<Shield size={18} color="#A78BFA" />}
            label="Ad Personalization"
            sub="Review and change your ad preferences"
            onPress={handleAdPreferences}
            showDivider
            textColor={colors.text}
            mutedColor={colors.textMuted}
            border={cardBorder}
          />
          <LinkRow
            icon={<AlertTriangle size={18} color="#F59E0B" />}
            label="Report Inappropriate Ads"
            sub="How to report offensive or unsuitable ads"
            onPress={handleReportAd}
            textColor={colors.text}
            mutedColor={colors.textMuted}
            border={cardBorder}
          />
        </SettingsCard>

        {/* ── Legal & Privacy ── */}
        <SectionLabel label="Legal & Privacy" teal={tealLight} />
        <SettingsCard
          bg={isDark ? 'rgba(8,20,45,0.68)' : 'rgba(255,255,255,0.97)'}
          border={cardBorder}
        >
          <LinkRow
            icon={<ExternalLink size={18} color="#60A5FA" />}
            label="Privacy Policy"
            sub="How we handle your data"
            onPress={() => openURL('https://reel-smart.com/privacy-policy')}
            showDivider
            textColor={colors.text}
            mutedColor={colors.textMuted}
            border={cardBorder}
          />
          <LinkRow
            icon={<ExternalLink size={18} color="#60A5FA" />}
            label="Terms of Use (EULA)"
            sub="End User License Agreement"
            onPress={() => openURL('https://reel-smart.com/end-user-agreement-eula')}
            showDivider
            textColor={colors.text}
            mutedColor={colors.textMuted}
            border={cardBorder}
          />
          <LinkRow
            icon={<ExternalLink size={18} color="#60A5FA" />}
            label="Developer & Safety"
            sub="About the team and safety info"
            onPress={() => openURL('https://reel-smart.com/about')}
            textColor={colors.text}
            mutedColor={colors.textMuted}
            border={cardBorder}
          />
        </SettingsCard>

        {/* ── About ── */}
        <SectionLabel label="About" teal={tealLight} />
        <SettingsCard
          bg={isDark ? 'rgba(8,20,45,0.68)' : 'rgba(255,255,255,0.97)'}
          border={cardBorder}
        >
          <LinkRow
            icon={<Info size={18} color="#94A3B8" />}
            label="About Reel-Smart"
            sub="Version 1.0.0 · AI Fish Identification"
            onPress={() =>
              Alert.alert(
                'Reel-Smart',
                'v1.0.0\n\nAI-powered fishing companion.\n\nPowered by Google Gemini 2.5 Pro'
              )
            }
            textColor={colors.text}
            mutedColor={colors.textMuted}
            border={cardBorder}
          />
        </SettingsCard>
      </ScrollView>

      <BottomNavBar />
    </View>
  );
}

/* ── Reusable building blocks ── */

function SectionLabel({ label, teal }: { label: string; teal: string }) {
  return (
    <Text
      style={{
        fontSize: 10,
        fontWeight: '700',
        color: teal,
        textTransform: 'uppercase',
        letterSpacing: 1.5,
        marginBottom: 10,
        marginTop: 6,
      }}
    >
      {label}
    </Text>
  );
}

function SettingsCard({
  children,
  bg,
  border,
}: {
  children: React.ReactNode;
  bg: string;
  border: string;
}) {
  return (
    <View
      style={{
        backgroundColor: bg,
        borderRadius: 14,
        paddingHorizontal: 16,
        borderWidth: 1,
        borderColor: border,
        marginBottom: 22,
        shadowColor: 'rgba(0,0,0,0.08)',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 1,
        shadowRadius: 8,
        elevation: 2,
      }}
    >
      {children}
    </View>
  );
}

function RowBase({
  icon,
  label,
  sub,
  right,
  showDivider,
  danger,
  textColor,
  mutedColor,
  border,
}: {
  icon: React.ReactNode;
  label: string;
  sub: string;
  right: React.ReactNode;
  showDivider?: boolean;
  danger?: boolean;
  textColor: string;
  mutedColor: string;
  border: string;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        borderBottomWidth: showDivider ? 1 : 0,
        borderColor: border,
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          backgroundColor: 'rgba(128,128,128,0.1)',
          borderRadius: 8,
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 14,
          borderWidth: 1,
          borderColor: border,
        }}
      >
        {icon}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: '700', color: danger ? '#F87171' : textColor }}>
          {label}
        </Text>
        <Text style={{ fontSize: 11, color: mutedColor, marginTop: 1 }}>{sub}</Text>
      </View>
      {right}
    </View>
  );
}

function ToggleRow({
  icon,
  label,
  sub,
  value,
  onToggle,
  showDivider,
  teal,
  textColor,
  mutedColor,
  border,
  switchOff,
}: {
  icon: React.ReactNode;
  label: string;
  sub: string;
  value: boolean;
  onToggle: () => void;
  showDivider?: boolean;
  teal: string;
  textColor: string;
  mutedColor: string;
  border: string;
  switchOff: string;
}) {
  return (
    <RowBase
      icon={icon}
      label={label}
      sub={sub}
      showDivider={showDivider}
      textColor={textColor}
      mutedColor={mutedColor}
      border={border}
      right={
        <Switch
          value={value}
          onValueChange={onToggle}
          trackColor={{ false: switchOff, true: 'rgba(13,148,136,0.7)' }}
          thumbColor={value ? teal : 'rgba(200,200,200,0.9)'}
        />
      }
    />
  );
}

function LinkRow({
  icon,
  label,
  sub,
  onPress,
  showDivider,
  danger,
  textColor,
  mutedColor,
  border,
}: {
  icon: React.ReactNode;
  label: string;
  sub: string;
  onPress: () => void;
  showDivider?: boolean;
  danger?: boolean;
  textColor: string;
  mutedColor: string;
  border: string;
}) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
      <RowBase
        icon={icon}
        label={label}
        sub={sub}
        showDivider={showDivider}
        danger={danger}
        textColor={textColor}
        mutedColor={mutedColor}
        border={border}
        right={<ChevronRight size={18} color={danger ? '#F87171' : mutedColor} />}
      />
    </TouchableOpacity>
  );
}

function SegmentRow({
  icon,
  label,
  sub,
  options,
  selected,
  onSelect,
  showDivider,
  teal,
  textColor,
  mutedColor,
  border,
  isDark,
}: {
  icon: React.ReactNode;
  label: string;
  sub: string;
  options: { value: string; label: string }[];
  selected: string;
  onSelect: (v: string) => void;
  showDivider?: boolean;
  teal: string;
  textColor: string;
  mutedColor: string;
  border: string;
  isDark: boolean;
}) {
  return (
    <View
      style={{
        paddingVertical: 14,
        borderBottomWidth: showDivider ? 1 : 0,
        borderColor: border,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
        <View
          style={{
            width: 36,
            height: 36,
            backgroundColor: 'rgba(128,128,128,0.1)',
            borderRadius: 8,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 14,
            borderWidth: 1,
            borderColor: border,
          }}
        >
          {icon}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: textColor }}>{label}</Text>
          <Text style={{ fontSize: 11, color: mutedColor, marginTop: 1 }}>{sub}</Text>
        </View>
      </View>
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(13,148,136,0.06)',
          borderRadius: 10,
          padding: 3,
          borderWidth: 1,
          borderColor: border,
        }}
      >
        {options.map((opt) => (
          <TouchableOpacity
            key={opt.value}
            onPress={() => onSelect(opt.value)}
            style={{
              flex: 1,
              paddingVertical: 8,
              borderRadius: 8,
              alignItems: 'center',
              backgroundColor:
                selected === opt.value
                  ? isDark
                    ? 'rgba(45,212,191,0.22)'
                    : 'rgba(13,148,136,0.15)'
                  : 'transparent',
              borderWidth: selected === opt.value ? 1 : 0,
              borderColor: border,
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: '700',
                color: selected === opt.value ? teal : mutedColor,
              }}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}
