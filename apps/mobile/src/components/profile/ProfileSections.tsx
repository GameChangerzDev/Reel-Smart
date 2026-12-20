import React from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { ChevronRight, Lock, Trophy, Fish, Calendar, Award, Compass } from 'lucide-react-native';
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

export function SectionLabel({ label, subtitle }: { label: string; subtitle?: string }) {
  return (
    <View style={{ marginBottom: 10, paddingHorizontal: 2 }}>
      <Text
        accessibilityRole="header"
        style={{
          fontSize: 11,
          fontWeight: '800',
          color: PROFILE_COLORS.tealLight,
          textTransform: 'uppercase',
          letterSpacing: 1.4,
        }}
      >
        {label}
      </Text>
      {subtitle ? (
        <Text style={{ fontSize: 12, color: PROFILE_COLORS.subtleText, marginTop: 2 }}>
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
  const isEditable = editing && !readOnly && Boolean(onChangeText);

  return (
    <View
      style={{
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: noBorder ? 0 : 1,
        borderColor: PROFILE_COLORS.cardBorder,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5 }}>
        {icon}
        <Text
          style={{
            fontSize: 10,
            color: PROFILE_COLORS.tealLight,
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
              backgroundColor: 'rgba(255,255,255,0.08)',
              borderRadius: 999,
              paddingHorizontal: 8,
              paddingVertical: 2,
            }}
          >
            <Text style={{ color: 'rgba(255,255,255,0.48)', fontSize: 10, fontWeight: '600' }}>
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
          placeholderTextColor="rgba(255,255,255,0.28)"
          multiline={multiline}
          numberOfLines={multiline ? 3 : 1}
          autoFocus={false}
          keyboardType={keyboardType ?? 'default'}
          autoCapitalize={autoCapitalize ?? 'sentences'}
          accessibilityLabel={label}
          style={{
            fontSize: 15,
            color: '#FFF',
            marginTop: 2,
            borderBottomWidth: 1.5,
            borderColor: errorText ? PROFILE_COLORS.danger : PROFILE_COLORS.gold,
            paddingBottom: 6,
            minHeight: multiline ? 60 : 38,
          }}
        />
      ) : (
        <Text
          style={{
            fontSize: 15,
            color: value ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.34)',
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
          style={{ color: PROFILE_COLORS.danger, fontSize: 12, marginTop: 6, fontWeight: '600' }}
        >
          {errorText}
        </Text>
      ) : helperText ? (
        <Text style={{ color: PROFILE_COLORS.subtleText, fontSize: 11, marginTop: 4 }}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

export function FishingStatsGrid({ stats }: { stats: FishingStats }) {
  const cards = [
    {
      key: 'catches',
      label: 'Total Catches',
      value: String(stats.total),
      sub: stats.total === 1 ? '1 logged catch' : `${stats.total} logged catches`,
      icon: <Fish size={18} color={PROFILE_COLORS.tealLight} />,
      accent: PROFILE_COLORS.tealLight,
      isGold: false,
    },
    {
      key: 'species',
      label: 'Species ID’d',
      value: String(stats.species),
      sub: stats.species > 0 ? 'Unique species' : 'Log a catch to start',
      icon: <Award size={18} color={PROFILE_COLORS.tealLight} />,
      accent: PROFILE_COLORS.tealLight,
      isGold: false,
    },
    {
      key: 'trips',
      label: 'Fishing Trips',
      value: String(stats.trips),
      sub: stats.trips === 1 ? '1 day on the water' : `${stats.trips} days on the water`,
      icon: <Calendar size={18} color={PROFILE_COLORS.tealLight} />,
      accent: PROFILE_COLORS.tealLight,
      isGold: false,
    },
    {
      key: 'pb',
      label: 'Personal Best',
      value: stats.personalBest?.weightDisplay || '—',
      sub: stats.personalBest
        ? [stats.personalBest.species, stats.personalBest.dateDisplay].filter(Boolean).join(' · ')
        : 'No weighted catch yet',
      icon: <Trophy size={18} color={PROFILE_COLORS.goldLight} />,
      accent: PROFILE_COLORS.goldLight,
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
            backgroundColor: card.isGold ? 'rgba(28, 20, 6, 0.84)' : PROFILE_COLORS.cardBg,
            borderRadius: 16,
            padding: 14,
            borderWidth: 1.25,
            borderColor: card.isGold ? PROFILE_COLORS.goldBorder : PROFILE_COLORS.cardBorder,
            minHeight: 108,
            justifyContent: 'space-between',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text
              style={{
                fontSize: 10,
                fontWeight: '800',
                color: card.isGold ? PROFILE_COLORS.goldLight : PROFILE_COLORS.tealLight,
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
              color: card.isGold ? 'rgba(253, 230, 138, 0.78)' : PROFILE_COLORS.subtleText,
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
  const recent = catches.slice(0, 3);

  return (
    <View
      style={{
        backgroundColor: PROFILE_COLORS.cardBg,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: PROFILE_COLORS.cardBorder,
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
              backgroundColor: 'rgba(45,212,191,0.14)',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 10,
              borderWidth: 1,
              borderColor: PROFILE_COLORS.cardBorder,
            }}
          >
            <Compass size={22} color={PROFILE_COLORS.tealLight} />
          </View>
          <Text style={{ color: '#FFF', fontSize: 15, fontWeight: '800', textAlign: 'center' }}>
            Your fishing log is ready
          </Text>
          <Text
            style={{
              color: PROFILE_COLORS.subtleText,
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
              backgroundColor: PROFILE_COLORS.teal,
              borderRadius: 999,
              paddingHorizontal: 18,
              paddingVertical: 11,
              minHeight: 44,
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: '#FFF', fontSize: 13, fontWeight: '800' }}>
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
                  borderColor: PROFILE_COLORS.cardBorder,
                  gap: 12,
                }}
              >
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    backgroundColor: 'rgba(45,212,191,0.12)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: PROFILE_COLORS.cardBorder,
                  }}
                >
                  <Fish size={18} color={PROFILE_COLORS.tealLight} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '700' }}>
                    {item.species || 'Logged Catch'}
                  </Text>
                  <Text style={{ color: PROFILE_COLORS.subtleText, fontSize: 12, marginTop: 2 }}>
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
              backgroundColor: 'rgba(45,212,191,0.08)',
            }}
          >
            <Text style={{ color: PROFILE_COLORS.tealLight, fontSize: 13, fontWeight: '800' }}>
              View All {catches.length} Saved {catches.length === 1 ? 'Catch' : 'Catches'}
            </Text>
            <ChevronRight size={16} color={PROFILE_COLORS.tealLight} />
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
  const earnedPreview = unlocked.slice(-3).reverse();
  const upcomingPreview = locked.slice(0, 2);

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel="View all achievements"
      style={{
        backgroundColor: PROFILE_COLORS.cardBg,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: isSubscribed ? PROFILE_COLORS.goldBorder : PROFILE_COLORS.cardBorder,
        padding: 16,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: isSubscribed ? PROFILE_COLORS.goldBg : 'rgba(255,255,255,0.08)',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1.5,
            borderColor: isSubscribed ? PROFILE_COLORS.goldBorder : PROFILE_COLORS.cardBorder,
          }}
        >
          {isSubscribed ? (
            <Trophy size={22} color={PROFILE_COLORS.goldLight} fill="rgba(252,211,77,0.25)" />
          ) : (
            <Lock size={20} color="rgba(255,255,255,0.4)" />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 15 }}>
              {isSubscribed ? `${unlocked.length} / ${totalCount} Earned` : 'Pro Achievements'}
            </Text>
            <Text
              style={{
                color: isSubscribed ? PROFILE_COLORS.goldLight : 'rgba(255,255,255,0.35)',
                fontWeight: '800',
                fontSize: 14,
              }}
            >
              {isSubscribed ? `${pct}%` : 'Locked'}
            </Text>
          </View>
          <Text style={{ color: PROFILE_COLORS.subtleText, fontSize: 12, marginTop: 2 }}>
            {isSubscribed
              ? 'Tap to view all earned and upcoming badges'
              : 'Upgrade to Reel-Smart Pro to unlock angler badges'}
          </Text>
        </View>
        <ChevronRight size={16} color="rgba(255,255,255,0.35)" />
      </View>

      <View
        style={{
          height: 7,
          backgroundColor: 'rgba(255,255,255,0.1)',
          borderRadius: 4,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            height: '100%',
            width: isSubscribed ? `${pct}%` : '0%',
            backgroundColor: PROFILE_COLORS.goldLight,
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
              color: PROFILE_COLORS.goldLight,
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
                backgroundColor: 'rgba(245,158,11,0.1)',
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 10,
                borderWidth: 1,
                borderColor: 'rgba(245,158,11,0.32)',
              }}
            >
              <Text style={{ fontSize: 18 }}>{badge.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#FFF', fontSize: 13, fontWeight: '700' }}>
                  {badge.title}
                </Text>
                <Text style={{ color: 'rgba(253,230,138,0.75)', fontSize: 11, marginTop: 1 }}>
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
              color: 'rgba(255,255,255,0.45)',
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
                backgroundColor: 'rgba(255,255,255,0.04)',
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 9,
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.08)',
              }}
            >
              <Lock size={15} color="rgba(255,255,255,0.35)" />
              <View style={{ flex: 1 }}>
                <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: '700' }}>
                  {badge.title}
                </Text>
                <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11, marginTop: 1 }}>
                  {badge.description}
                </Text>
              </View>
              {isSubscribed ? (
                <Text style={{ color: 'rgba(255,255,255,0.45)', fontSize: 11, fontWeight: '700' }}>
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
