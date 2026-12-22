import React from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { ChevronRight, Lock, Trophy, Fish, Calendar, Award, Compass } from 'lucide-react-native';
import { useTheme } from '@/utils/useTheme';
import {
  FishingStats,
  formatCatchDate,
  formatCatchLength,
  formatCatchWeight,
} from '@/utils/profileHelpers';

export const PROFILE_COLORS = {
  bg: '#040B1C',
  tealLight: '#2DD4BF',
  teal: '#0D9488',
  cardBg: 'rgba(8, 20, 45, 0.78)',
  cardBorder: 'rgba(45, 212, 191, 0.28)',
  gold: '#F59E0B',
  goldLight: '#FCD34D',
  goldBg: 'rgba(245, 158, 11, 0.14)',
  goldBorder: 'rgba(245, 158, 11, 0.45)',
  danger: '#F87171',
  mutedText: 'rgba(165, 243, 252, 0.62)',
  subtleText: 'rgba(255, 255, 255, 0.48)',
};

function useProfileColors() {
  const { isDark, colors } = useTheme();
  return {
    ...PROFILE_COLORS,
    tealLight: isDark ? PROFILE_COLORS.tealLight : colors.teal,
    teal: colors.teal,
    cardBg: colors.card,
    cardBorder: colors.cardBorder,
    goldLight: isDark ? PROFILE_COLORS.goldLight : '#8A5B00',
    goldBg: isDark ? PROFILE_COLORS.goldBg : '#FFF4D6',
    goldBorder: isDark ? PROFILE_COLORS.goldBorder : '#E8C36A',
    danger: isDark ? PROFILE_COLORS.danger : '#B42318',
    mutedText: colors.textSub,
    subtleText: colors.cardTextMuted,
  };
}

export function SectionLabel({ label, subtitle }: { label: string; subtitle?: string }) {
  const profileColors = useProfileColors();
  const { isDark } = useTheme();
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        marginBottom: 10,
        paddingHorizontal: isDark ? 2 : 12,
        paddingVertical: isDark ? 0 : 7,
        borderRadius: 999,
        backgroundColor: isDark ? 'transparent' : 'rgba(247,253,251,0.94)',
        borderWidth: isDark ? 0 : 1,
        borderColor: isDark ? 'transparent' : '#FFFFFF',
      }}
    >
      <Text
        accessibilityRole="header"
        style={{
          fontSize: 11,
          fontWeight: '800',
          color: profileColors.tealLight,
          textTransform: 'uppercase',
          letterSpacing: 1.4,
        }}
      >
        {label}
      </Text>
      {subtitle ? (
        <Text style={{ fontSize: 12, color: profileColors.subtleText, marginTop: 2 }}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

export function ProfileFieldRow({
  icon,
  label,
  editing,
  value,
  draftValue,
  placeholder,
  onChangeText,
  noBorder,
  multiline,
  readOnly,
  helperText,
  errorText,
  keyboardType,
  autoCapitalize,
}: {
  icon: React.ReactNode;
  label: string;
  editing: boolean;
  value: string;
  draftValue?: string;
  placeholder?: string;
  onChangeText?: (v: string) => void;
  noBorder?: boolean;
  multiline?: boolean;
  readOnly?: boolean;
  helperText?: string;
  errorText?: string;
  keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'numbers-and-punctuation';
  autoCapitalize?: 'none' | 'sentences' | 'words';
}) {
  const profileColors = useProfileColors();
  const { colors } = useTheme();
  const isEditable = editing && !readOnly && Boolean(onChangeText);

  return (
    <View
      style={{
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: noBorder ? 0 : 1,
        borderColor: profileColors.cardBorder,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5 }}>
        {icon}
        <Text
          style={{
            fontSize: 10,
            color: profileColors.tealLight,
            fontWeight: '700',
            textTransform: 'uppercase',
            letterSpacing: 0.6,
            marginLeft: 10,
          }}
        >
          {label}
        </Text>
        {readOnly ? (
          <View
            style={{
              marginLeft: 'auto',
              backgroundColor: colors.inputBg,
              borderRadius: 999,
              paddingHorizontal: 8,
              paddingVertical: 2,
            }}
          >
            <Text style={{ color: colors.textMuted, fontSize: 10, fontWeight: '600' }}>
              Read-only
            </Text>
          </View>
        ) : null}
      </View>

      {isEditable ? (
        <TextInput
          value={draftValue ?? ''}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          multiline={multiline}
          numberOfLines={multiline ? 3 : 1}
          autoFocus={false}
          keyboardType={keyboardType ?? 'default'}
          autoCapitalize={autoCapitalize ?? 'sentences'}
          accessibilityLabel={label}
          style={{
            fontSize: 15,
            color: colors.cardText,
            marginTop: 2,
            borderBottomWidth: 1.5,
            borderColor: errorText ? profileColors.danger : profileColors.gold,
            paddingBottom: 6,
            minHeight: multiline ? 60 : 38,
          }}
        />
      ) : (
        <Text
          style={{
            fontSize: 15,
            color: value ? colors.cardText : colors.textMuted,
            marginTop: 2,
            lineHeight: 21,
          }}
        >
          {value || 'Not set'}
        </Text>
      )}

      {errorText ? (
        <Text
          accessibilityRole="alert"
          style={{ color: profileColors.danger, fontSize: 12, marginTop: 6, fontWeight: '600' }}
        >
          {errorText}
        </Text>
      ) : helperText ? (
        <Text style={{ color: profileColors.subtleText, fontSize: 11, marginTop: 4 }}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

export function FishingStatsGrid({ stats }: { stats: FishingStats }) {
  const profileColors = useProfileColors();
  const { colors } = useTheme();
  const cards = [
    {
      key: 'catches',
      label: 'Total Catches',
      value: String(stats.total),
      sub: stats.total === 1 ? '1 logged catch' : `${stats.total} logged catches`,
      icon: <Fish size={18} color={profileColors.tealLight} />,
      accent: profileColors.tealLight,
      isGold: false,
    },
    {
      key: 'species',
      label: 'Species ID’d',
      value: String(stats.species),
      sub: stats.species > 0 ? 'Unique species' : 'Log a catch to start',
      icon: <Award size={18} color={profileColors.tealLight} />,
      accent: profileColors.tealLight,
      isGold: false,
    },
    {
      key: 'trips',
      label: 'Fishing Trips',
      value: String(stats.trips),
      sub: stats.trips === 1 ? '1 day on the water' : `${stats.trips} days on the water`,
      icon: <Calendar size={18} color={profileColors.tealLight} />,
      accent: profileColors.tealLight,
      isGold: false,
    },
    {
      key: 'pb',
      label: 'Personal Best',
      value: stats.personalBest?.weightDisplay || '—',
      sub: stats.personalBest
        ? [stats.personalBest.species, stats.personalBest.dateDisplay].filter(Boolean).join(' · ')
        : 'No weighted catch yet',
      icon: <Trophy size={18} color={profileColors.goldLight} />,
      accent: profileColors.goldLight,
      isGold: true,
    },
  ];

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {cards.map((card) => (
        <View
          key={card.key}
          accessible
          accessibilityLabel={`${card.label}: ${card.value}, ${card.sub}`}
          style={{
            flexBasis: '48%',
            flexGrow: 1,
            backgroundColor: card.isGold ? (colors.bg === '#040B1C' ? 'rgba(28, 20, 6, 0.84)' : '#FFFAEB') : profileColors.cardBg,
            borderRadius: 16,
            padding: 14,
            borderWidth: 1.25,
            borderColor: card.isGold ? profileColors.goldBorder : profileColors.cardBorder,
            minHeight: 108,
            justifyContent: 'space-between',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text
              style={{
                fontSize: 10,
                fontWeight: '800',
                color: card.isGold ? profileColors.goldLight : profileColors.tealLight,
                textTransform: 'uppercase',
                letterSpacing: 0.7,
              }}
            >
              {card.label}
            </Text>
            {card.icon}
          </View>
          <Text
            numberOfLines={1}
            style={{
              fontSize: 24,
              fontWeight: '900',
              color: card.accent,
              marginTop: 8,
            }}
          >
            {card.value}
          </Text>
          <Text
            numberOfLines={2}
            style={{
              fontSize: 11,
              color: card.isGold ? (colors.bg === '#040B1C' ? 'rgba(253, 230, 138, 0.78)' : '#6D5A28') : profileColors.subtleText,
              marginTop: 4,
              lineHeight: 15,
            }}
          >
            {card.sub}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function CatchHistoryCard({
  catches,
  metricUnits,
  onOpenCatches,
}: {
  catches: any[];
  metricUnits: boolean;
  onOpenCatches: () => void;
}) {
  const profileColors = useProfileColors();
  const { colors } = useTheme();
  const recent = catches.slice(0, 3);

  return (
    <View
      style={{
        backgroundColor: profileColors.cardBg,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: profileColors.cardBorder,
        overflow: 'hidden',
      }}
    >
      {recent.length === 0 ? (
        <View style={{ padding: 20, alignItems: 'center' }}>
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: colors.inputBg,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 10,
              borderWidth: 1,
              borderColor: profileColors.cardBorder,
            }}
          >
            <Compass size={22} color={profileColors.tealLight} />
          </View>
          <Text style={{ color: colors.cardText, fontSize: 15, fontWeight: '800', textAlign: 'center' }}>
            Your fishing log is ready
          </Text>
          <Text
            style={{
              color: profileColors.subtleText,
              fontSize: 13,
              textAlign: 'center',
              marginTop: 4,
              lineHeight: 19,
            }}
          >
            Log your first catch to unlock personal bests, species totals, and trip history.
          </Text>
          <TouchableOpacity
            onPress={onOpenCatches}
            accessibilityRole="button"
            accessibilityLabel="Log your first catch"
            style={{
              marginTop: 14,
              backgroundColor: profileColors.teal,
              borderRadius: 999,
              paddingHorizontal: 18,
              paddingVertical: 11,
              minHeight: 44,
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800' }}>
              Log Your First Catch
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {recent.map((item, idx) => {
            const weight = formatCatchWeight(item.estimated_weight_lb, metricUnits);
            const length = formatCatchLength(item.estimated_length_in, metricUnits);
            const dateStr = formatCatchDate(item.caught_at ?? item.created_at);
            const meta = [weight, length, dateStr].filter(Boolean).join(' · ');

            return (
              <View
                key={String(item.id ?? idx)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 16,
                  paddingVertical: 13,
                  borderBottomWidth: 1,
                  borderColor: profileColors.cardBorder,
                  gap: 12,
                }}
              >
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    backgroundColor: colors.inputBg,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: profileColors.cardBorder,
                  }}
                >
                  <Fish size={18} color={profileColors.tealLight} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.cardText, fontSize: 14, fontWeight: '700' }}>
                    {item.species || 'Logged Catch'}
                  </Text>
                  <Text style={{ color: profileColors.subtleText, fontSize: 12, marginTop: 2 }}>
                    {meta || item.location_name || 'Saved in catch log'}
                  </Text>
                </View>
              </View>
            );
          })}
          <TouchableOpacity
            onPress={onOpenCatches}
            accessibilityRole="button"
            accessibilityLabel="View full catch history"
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 16,
              paddingVertical: 14,
              minHeight: 48,
              backgroundColor: colors.inputBg,
            }}
          >
            <Text style={{ color: profileColors.tealLight, fontSize: 13, fontWeight: '800' }}>
              View All {catches.length} Saved {catches.length === 1 ? 'Catch' : 'Catches'}
            </Text>
            <ChevronRight size={16} color={profileColors.tealLight} />
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

export function AchievementsShowcaseCard({
  isSubscribed,
  unlocked,
  locked,
  totalCount,
  pct,
  onPress,
}: {
  isSubscribed: boolean;
  unlocked: Array<{ id: string; emoji: string; title: string; description: string; color: string }>;
  locked: Array<{
    id: string;
    emoji: string;
    title: string;
    description: string;
    current: number;
    requirement: number;
  }>;
  totalCount: number;
  pct: number;
  onPress: () => void;
}) {
  const profileColors = useProfileColors();
  const { colors } = useTheme();
  const earnedPreview = unlocked.slice(-3).reverse();
  const upcomingPreview = locked.slice(0, 2);

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel="View all achievements"
      style={{
        backgroundColor: profileColors.cardBg,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: isSubscribed ? profileColors.goldBorder : profileColors.cardBorder,
        padding: 16,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: isSubscribed ? profileColors.goldBg : colors.inputBg,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1.5,
            borderColor: isSubscribed ? profileColors.goldBorder : profileColors.cardBorder,
          }}
        >
          {isSubscribed ? (
            <Trophy size={22} color={profileColors.goldLight} fill="rgba(252,211,77,0.25)" />
          ) : (
            <Lock size={20} color={colors.textMuted} />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: colors.cardText, fontWeight: '800', fontSize: 15 }}>
              {isSubscribed ? `${unlocked.length} / ${totalCount} Earned` : 'Pro Achievements'}
            </Text>
            <Text
              style={{
                color: isSubscribed ? profileColors.goldLight : colors.textMuted,
                fontWeight: '800',
                fontSize: 14,
              }}
            >
              {isSubscribed ? `${pct}%` : 'Locked'}
            </Text>
          </View>
          <Text style={{ color: profileColors.subtleText, fontSize: 12, marginTop: 2 }}>
            {isSubscribed
              ? 'Tap to view all earned and upcoming badges'
              : 'Upgrade to Reel-Smart Pro to unlock angler badges'}
          </Text>
        </View>
        <ChevronRight size={16} color={colors.textMuted} />
      </View>

      <View
        style={{
          height: 7,
          backgroundColor: colors.inputBg,
          borderRadius: 4,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            height: '100%',
            width: isSubscribed ? `${pct}%` : '0%',
            backgroundColor: profileColors.goldLight,
            borderRadius: 4,
          }}
        />
      </View>

      {isSubscribed && earnedPreview.length > 0 ? (
        <View style={{ marginTop: 14, gap: 8 }}>
          <Text
            style={{
              fontSize: 10,
              fontWeight: '800',
              color: profileColors.goldLight,
              textTransform: 'uppercase',
              letterSpacing: 0.8,
            }}
          >
            Earned Badges
          </Text>
          {earnedPreview.map((badge) => (
            <View
              key={badge.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                backgroundColor: profileColors.goldBg,
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 10,
                borderWidth: 1,
                borderColor: profileColors.goldBorder,
              }}
            >
              <Text style={{ fontSize: 18 }}>{badge.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.cardText, fontSize: 13, fontWeight: '700' }}>
                  {badge.title}
                </Text>
                <Text style={{ color: colors.cardTextMuted, fontSize: 11, marginTop: 1 }}>
                  {badge.description}
                </Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {upcomingPreview.length > 0 ? (
        <View style={{ marginTop: 14, gap: 8 }}>
          <Text
            style={{
              fontSize: 10,
              fontWeight: '800',
              color: colors.textMuted,
              textTransform: 'uppercase',
              letterSpacing: 0.8,
            }}
          >
            {isSubscribed ? 'Up Next (Locked)' : 'Preview Badges'}
          </Text>
          {upcomingPreview.map((badge) => (
            <View
              key={badge.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                backgroundColor: colors.inputBg,
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 9,
                borderWidth: 1,
                borderColor: profileColors.cardBorder,
              }}
            >
              <Lock size={15} color={colors.textMuted} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.cardText, fontSize: 13, fontWeight: '700' }}>
                  {badge.title}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 1 }}>
                  {badge.description}
                </Text>
              </View>
              {isSubscribed ? (
                <Text style={{ color: colors.textMuted, fontSize: 11, fontWeight: '700' }}>
                  {Math.min(badge.current, badge.requirement)}/{badge.requirement}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
    </TouchableOpacity>
  );
}
