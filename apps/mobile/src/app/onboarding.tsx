/**
 * Onboarding Walkthrough — Reel-Smart
 *
 * A rich, illustrated slide-by-slide tour covering:
 *  – Free features: Catch Log (3 free), Community, Fishing Tips
 *  – Pro features:  AI Fish ID, Map, Conditions, Solunar, Species Guide,
 *                   Regulations, 7-Day Forecast, Achievements
 *
 * Each slide renders a mini phone-frame mockup of the feature, an
 * animated glow accent, and a FREE / PRO pill badge.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import {
  BookOpen,
  Camera,
  CheckCircle,
  ChevronRight,
  CloudSun,
  Fish,
  Map as MapIcon,
  Star,
  Trophy,
  Lock,
} from 'lucide-react-native';
import React, { useCallback, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  FlatList,
  Text,
  TouchableOpacity,
  View,
  type ListRenderItemInfo,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const ONBOARDING_KEY = 'reel_smart_onboarding_done';

const { width: SW } = Dimensions.get('window');

const LOGO_URL =
  `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/c789abd7-4473-4c8d-932f-f572f6c755b8.jpg`;
const UNDERWATER_BG = `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/67fc405a-0bd4-4a2a-b166-9ea82c079619.jpg`;
const PRO_BADGE_URL =
  `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/259f7140-6eba-462a-ac06-4668a8cd8a95.png`;

const TEAL = '#2DD4BF';
const BG = '#040B1C';
const CARD = 'rgba(8,22,48,0.82)';

// ─── Slide definitions ────────────────────────────────────────────────────────

type Badge = 'FREE' | 'PRO' | null;

interface BulletItem {
  text: string;
  sub?: string;
}

interface Slide {
  id: string;
  badge: Badge;
  tint: string;
  title: string;
  subtitle: string;
  bullets?: BulletItem[];
  MockupComponent: React.ComponentType<{ tint: string }>;
}

// ── Mockup: Welcome ──
function WelcomeMockup({ tint }: { tint: string }) {
  const pulse = useRef(new Animated.Value(1)).current;
  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.08, duration: 1400, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 1400, useNativeDriver: true }),
      ])
    ).start();
  }, [pulse]);

  return (
    <View style={{ alignItems: 'center', gap: 16 }}>
      <Animated.View
        style={{
          transform: [{ scale: pulse }],
          width: 100,
          height: 100,
          borderRadius: 50,
          backgroundColor: `${tint}22`,
          borderWidth: 2,
          borderColor: `${tint}55`,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <Image source={{ uri: LOGO_URL }} style={{ width: 80, height: 80 }} contentFit="contain" />
      </Animated.View>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        {['🎣', '🐟', '🌊', '⚡', '🗺️'].map((e, i) => (
          <Text key={i} style={{ fontSize: 22 }}>
            {e}
          </Text>
        ))}
      </View>
      <View
        style={{
          backgroundColor: `${tint}18`,
          borderRadius: 12,
          paddingHorizontal: 20,
          paddingVertical: 12,
          borderWidth: 1,
          borderColor: `${tint}33`,
        }}
      >
        <Text
          style={{
            color: tint,
            fontSize: 13,
            fontWeight: '700',
            textAlign: 'center',
            letterSpacing: 0.3,
          }}
        >
          AI-Powered Fishing Companion
        </Text>
      </View>
    </View>
  );
}

// ── Mockup: Home Dashboard ──
function HomeMockup({ tint }: { tint: string }) {
  const actions = [
    { icon: Camera, label: 'Identify', color: '#2DD4BF' },
    { icon: MapIcon, label: 'Map', color: '#38BDF8' },
    { icon: Fish, label: 'Catches', color: '#A78BFA' },
    { icon: CloudSun, label: 'Conditions', color: '#FCD34D' },
    { icon: BookOpen, label: 'Species', color: '#34D399' },
    { icon: Trophy, label: 'Awards', color: '#F87171' },
  ];
  return (
    <PhoneFrame tint={tint}>
      {/* Mini weather strip */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: 10,
          backgroundColor: 'rgba(45,212,191,0.1)',
          borderRadius: 8,
          padding: 8,
        }}
      >
        {['🌡 72°', '💨 8kt', '🌙 85%'].map((s, i) => (
          <Text key={i} style={{ color: '#a5f3fc', fontSize: 10, fontWeight: '700' }}>
            {s}
          </Text>
        ))}
      </View>
      {/* Quick actions grid */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {actions.map(({ icon: Icon, label, color }) => (
          <View
            key={label}
            style={{
              width: '30%',
              backgroundColor: `${color}18`,
              borderRadius: 10,
              padding: 8,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: `${color}33`,
            }}
          >
            <Icon size={16} color={color} />
            <Text style={{ color: '#fff', fontSize: 9, fontWeight: '700', marginTop: 4 }}>
              {label}
            </Text>
          </View>
        ))}
      </View>
    </PhoneFrame>
  );
}

// ── Mockup: AI Fish ID ──
function FishIdMockup({ tint }: { tint: string }) {
  const scan = useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(scan, { toValue: 1, duration: 1600, useNativeDriver: true }),
        Animated.timing(scan, { toValue: 0, duration: 1600, useNativeDriver: true }),
      ])
    ).start();
  }, [scan]);
  const translateY = scan.interpolate({ inputRange: [0, 1], outputRange: [0, 60] });

  return (
    <PhoneFrame tint={tint}>
      {/* Camera viewfinder */}
      <View
        style={{
          height: 80,
          borderRadius: 10,
          backgroundColor: 'rgba(0,0,0,0.5)',
          marginBottom: 10,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: `${tint}44`,
        }}
      >
        <Text style={{ fontSize: 28 }}>🐟</Text>
        {/* Scan line */}
        <Animated.View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            height: 2,
            backgroundColor: tint,
            opacity: 0.7,
            transform: [{ translateY }],
          }}
        />
        {/* Corner brackets */}
        {[
          { top: 4, left: 4 },
          { top: 4, right: 4 },
          { bottom: 4, left: 4 },
          { bottom: 4, right: 4 },
        ].map((pos, i) => (
          <View
            key={i}
            style={{
              position: 'absolute',
              width: 14,
              height: 14,
              borderColor: tint,
              borderTopWidth: i < 2 ? 2 : 0,
              borderBottomWidth: i >= 2 ? 2 : 0,
              borderLeftWidth: i % 2 === 0 ? 2 : 0,
              borderRightWidth: i % 2 !== 0 ? 2 : 0,
              ...pos,
            }}
          />
        ))}
      </View>
      {/* Result card */}
      <View
        style={{
          backgroundColor: 'rgba(45,212,191,0.12)',
          borderRadius: 8,
          padding: 8,
          borderWidth: 1,
          borderColor: `${tint}33`,
        }}
      >
        <Text style={{ color: tint, fontSize: 11, fontWeight: '800' }}>🐟 Largemouth Bass</Text>
        <Text style={{ color: 'rgba(165,243,252,0.6)', fontSize: 9, marginTop: 2 }}>
          Min size: 14" · Season: Open
        </Text>
      </View>
    </PhoneFrame>
  );
}

// ── Mockup: Fishing Map ──
function MapMockup({ tint }: { tint: string }) {
  const pins = [
    { top: 30, left: 40, emoji: '📍', label: 'Bass Hole' },
    { top: 55, left: 70, emoji: '📍', label: 'Pier Access' },
    { top: 70, left: 25, emoji: '📍', label: 'Boat Ramp' },
  ];
  const bounce = useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(bounce, { toValue: -6, duration: 700, useNativeDriver: true }),
        Animated.timing(bounce, { toValue: 0, duration: 700, useNativeDriver: true }),
      ])
    ).start();
  }, [bounce]);

  return (
    <PhoneFrame tint={tint}>
      <View
        style={{
          height: 100,
          borderRadius: 10,
          backgroundColor: 'rgba(14,116,144,0.25)',
          overflow: 'hidden',
          position: 'relative',
          borderWidth: 1,
          borderColor: `${tint}33`,
        }}
      >
        {/* Grid lines */}
        {[20, 50, 80].map((top) => (
          <View
            key={top}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: `${top}%`,
              height: 1,
              backgroundColor: 'rgba(45,212,191,0.08)',
            }}
          />
        ))}
        {[25, 50, 75].map((left) => (
          <View
            key={left}
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${left}%`,
              width: 1,
              backgroundColor: 'rgba(45,212,191,0.08)',
            }}
          />
        ))}
        {pins.map((pin, i) => (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              top: pin.top,
              left: pin.left,
              transform: [{ translateY: i === 0 ? bounce : 0 }],
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 14 }}>{pin.emoji}</Text>
            <View
              style={{
                backgroundColor: 'rgba(4,11,28,0.85)',
                borderRadius: 4,
                paddingHorizontal: 4,
                paddingVertical: 1,
                borderWidth: 1,
                borderColor: `${tint}44`,
              }}
            >
              <Text style={{ color: tint, fontSize: 7, fontWeight: '700' }}>{pin.label}</Text>
            </View>
          </Animated.View>
        ))}
      </View>
    </PhoneFrame>
  );
}

// ── Mockup: Conditions ──
function ConditionsMockup({ tint }: { tint: string }) {
  const wave = useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    Animated.loop(
      Animated.timing(wave, { toValue: 1, duration: 2200, useNativeDriver: true })
    ).start();
  }, [wave]);

  const stats = [
    { label: 'Fishing Score', value: '92%', color: '#34D399' },
    { label: 'Tide', value: '↑ Rising', color: '#38BDF8' },
    { label: 'Moon', value: '🌖 78%', color: '#FCD34D' },
    { label: 'Best Window', value: '6–9 AM', color: tint },
  ];

  return (
    <PhoneFrame tint={tint}>
      <View style={{ gap: 6 }}>
        {/* Score bar */}
        <View
          style={{
            backgroundColor: 'rgba(52,211,153,0.15)',
            borderRadius: 8,
            padding: 8,
            alignItems: 'center',
          }}
        >
          <Text style={{ color: '#34D399', fontSize: 22, fontWeight: '900' }}>92</Text>
          <Text style={{ color: 'rgba(165,243,252,0.5)', fontSize: 8, fontWeight: '700' }}>
            FISHING SCORE
          </Text>
        </View>
        {/* Stat grid */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
          {stats.slice(1).map(({ label, value, color }) => (
            <View
              key={label}
              style={{
                flex: 1,
                minWidth: '45%',
                backgroundColor: 'rgba(45,212,191,0.08)',
                borderRadius: 7,
                padding: 6,
                borderWidth: 1,
                borderColor: `${color}33`,
              }}
            >
              <Text style={{ color, fontSize: 11, fontWeight: '800' }}>{value}</Text>
              <Text style={{ color: 'rgba(165,243,252,0.45)', fontSize: 8, marginTop: 1 }}>
                {label}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </PhoneFrame>
  );
}

// ── Mockup: Catch Log ──
function CatchMockup({ tint }: { tint: string }) {
  const catches = [
    { species: 'Largemouth Bass', size: '17"  ·  3.2 lbs', emoji: '🐟', color: '#2DD4BF' },
    { species: 'Crappie', size: '11"  ·  0.8 lbs', emoji: '🐠', color: '#A78BFA' },
    { species: 'Catfish', size: '22"  ·  6.1 lbs', emoji: '🐡', color: '#FCD34D' },
  ];
  return (
    <PhoneFrame tint={tint}>
      <View style={{ gap: 6 }}>
        {catches.map((c, i) => (
          <View
            key={i}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: `${c.color}12`,
              borderRadius: 8,
              padding: 8,
              gap: 8,
              borderWidth: 1,
              borderColor: `${c.color}28`,
            }}
          >
            <Text style={{ fontSize: 20 }}>{c.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>{c.species}</Text>
              <Text style={{ color: 'rgba(165,243,252,0.5)', fontSize: 8 }}>{c.size}</Text>
            </View>
            <CheckCircle size={12} color={c.color} />
          </View>
        ))}
        <View
          style={{
            borderRadius: 8,
            borderWidth: 1,
            borderColor: `${tint}33`,
            borderStyle: 'dashed',
            padding: 8,
            alignItems: 'center',
          }}
        >
          <Text style={{ color: `${tint}88`, fontSize: 9, fontWeight: '700' }}>+ LOG A CATCH</Text>
        </View>
      </View>
    </PhoneFrame>
  );
}

// ── Mockup: Community ──
function CommunityMockup({ tint }: { tint: string }) {
  const posts = [
    { name: 'Jake R.', tip: 'Use live shrimp at dawn near the pier pilings 🦐', likes: 24 },
    { name: 'Maria S.', tip: 'Topwater works great this time of year before 7am!', likes: 17 },
  ];
  return (
    <PhoneFrame tint={tint}>
      <View style={{ gap: 8 }}>
        {posts.map((p, i) => (
          <View
            key={i}
            style={{
              backgroundColor: 'rgba(52,211,153,0.1)',
              borderRadius: 10,
              padding: 8,
              borderWidth: 1,
              borderColor: 'rgba(52,211,153,0.25)',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <View
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 10,
                  backgroundColor: tint,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ color: '#000', fontSize: 9, fontWeight: '800' }}>{p.name[0]}</Text>
              </View>
              <Text style={{ color: tint, fontSize: 9, fontWeight: '700' }}>{p.name}</Text>
            </View>
            <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 9, lineHeight: 13 }}>
              {p.tip}
            </Text>
            <Text style={{ color: 'rgba(165,243,252,0.4)', fontSize: 8, marginTop: 4 }}>
              ❤️ {p.likes} likes
            </Text>
          </View>
        ))}
      </View>
    </PhoneFrame>
  );
}

// ── Mockup: Species Guide ──
function SpeciesMockup({ tint }: { tint: string }) {
  const species = [
    { emoji: '🐟', name: 'Largemouth Bass', water: 'Freshwater' },
    { emoji: '🐠', name: 'Red Snapper', water: 'Saltwater' },
    { emoji: '🦈', name: 'Mahi-Mahi', water: 'Saltwater' },
  ];
  return (
    <PhoneFrame tint={tint}>
      <View style={{ gap: 5 }}>
        {species.map((s, i) => (
          <View
            key={i}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              backgroundColor: 'rgba(167,139,250,0.1)',
              borderRadius: 8,
              padding: 8,
              borderWidth: 1,
              borderColor: 'rgba(167,139,250,0.25)',
            }}
          >
            <Text style={{ fontSize: 18 }}>{s.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>{s.name}</Text>
              <Text style={{ color: 'rgba(165,243,252,0.5)', fontSize: 8 }}>{s.water}</Text>
            </View>
            <ChevronRight size={10} color="rgba(165,243,252,0.3)" />
          </View>
        ))}
        <Text style={{ color: 'rgba(165,243,252,0.35)', fontSize: 8, textAlign: 'center' }}>
          50+ species in the guide
        </Text>
      </View>
    </PhoneFrame>
  );
}

// ── Mockup: Regulations ──
function RegulationsMockup({ tint }: { tint: string }) {
  const rules = [
    { icon: '📏', label: 'Min Size', value: '14 inches' },
    { icon: '🎣', label: 'Daily Bag', value: '5 fish' },
    { icon: '📅', label: 'Season', value: 'Jan 1 – Dec 31' },
    { icon: '📝', label: 'License', value: 'Required' },
  ];
  return (
    <PhoneFrame tint={tint}>
      <View
        style={{
          backgroundColor: 'rgba(251,191,36,0.1)',
          borderRadius: 8,
          padding: 6,
          borderWidth: 1,
          borderColor: 'rgba(251,191,36,0.25)',
          marginBottom: 6,
        }}
      >
        <Text style={{ color: '#FCD34D', fontSize: 10, fontWeight: '800', textAlign: 'center' }}>
          Florida · Largemouth Bass
        </Text>
      </View>
      <View style={{ gap: 5 }}>
        {rules.map((r) => (
          <View
            key={r.label}
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              backgroundColor: 'rgba(45,212,191,0.06)',
              borderRadius: 6,
              paddingHorizontal: 8,
              paddingVertical: 5,
            }}
          >
            <Text style={{ color: 'rgba(165,243,252,0.6)', fontSize: 8 }}>
              {r.icon} {r.label}
            </Text>
            <Text style={{ color: '#fff', fontSize: 9, fontWeight: '700' }}>{r.value}</Text>
          </View>
        ))}
      </View>
    </PhoneFrame>
  );
}

// ── Mockup: Achievements ──
function AchievementsMockup({ tint }: { tint: string }) {
  const badges = [
    { emoji: '🏅', label: 'First Catch', unlocked: true },
    { emoji: '🎯', label: '10 Species', unlocked: true },
    { emoji: '🏆', label: 'Big Fish', unlocked: false },
    { emoji: '🌊', label: 'Saltwater', unlocked: false },
    { emoji: '⭐', label: 'Community', unlocked: false },
    { emoji: '🔥', label: '30-Day Streak', unlocked: false },
  ];
  return (
    <PhoneFrame tint={tint}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {badges.map((b, i) => (
          <View
            key={i}
            style={{
              width: '30%',
              alignItems: 'center',
              backgroundColor: b.unlocked ? 'rgba(248,113,113,0.15)' : 'rgba(45,212,191,0.05)',
              borderRadius: 8,
              padding: 7,
              borderWidth: 1,
              borderColor: b.unlocked ? 'rgba(248,113,113,0.35)' : 'rgba(45,212,191,0.1)',
              opacity: b.unlocked ? 1 : 0.45,
            }}
          >
            <Text style={{ fontSize: 18 }}>{b.emoji}</Text>
            <Text
              style={{
                color: b.unlocked ? '#F87171' : 'rgba(165,243,252,0.5)',
                fontSize: 7,
                fontWeight: '700',
                textAlign: 'center',
                marginTop: 3,
              }}
            >
              {b.label}
            </Text>
          </View>
        ))}
      </View>
    </PhoneFrame>
  );
}

// ── Mockup: Pro Upgrade ──
function ProMockup({ tint }: { tint: string }) {
  const shine = useRef(new Animated.Value(-1)).current;
  React.useEffect(() => {
    Animated.loop(
      Animated.timing(shine, { toValue: 2, duration: 2000, useNativeDriver: true })
    ).start();
  }, [shine]);
  const translateX = shine.interpolate({ inputRange: [-1, 2], outputRange: [-120, 120] });

  return (
    <PhoneFrame tint={tint}>
      <View style={{ alignItems: 'center', gap: 10 }}>
        <Image
          source={{ uri: PRO_BADGE_URL }}
          style={{ width: 56, height: 56 }}
          contentFit="contain"
        />
        <View style={{ gap: 5, width: '100%' }}>
          {['Unlimited AI Fish ID', '7-Day Forecast', 'GPS Fishing Map', 'Solunar Feed Times'].map(
            (f) => (
              <View key={f} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <CheckCircle size={10} color={tint} />
                <Text style={{ color: '#fff', fontSize: 9, fontWeight: '600' }}>{f}</Text>
              </View>
            )
          )}
        </View>
        {/* CTA button with shine */}
        <View
          style={{
            backgroundColor: tint,
            borderRadius: 20,
            paddingVertical: 8,
            paddingHorizontal: 24,
            overflow: 'hidden',
            width: '100%',
            alignItems: 'center',
          }}
        >
          <Animated.View
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              width: 40,
              backgroundColor: 'rgba(255,255,255,0.3)',
              transform: [{ translateX }, { skewX: '-20deg' }],
            }}
          />
          <Text style={{ color: '#040B1C', fontSize: 11, fontWeight: '900' }}>Go Pro →</Text>
        </View>
      </View>
    </PhoneFrame>
  );
}

// ── Shared phone frame wrapper ──
function PhoneFrame({ children, tint }: { children: React.ReactNode; tint: string }) {
  return (
    <View
      style={{
        width: SW * 0.68,
        backgroundColor: CARD,
        borderRadius: 20,
        borderWidth: 1.5,
        borderColor: `${tint}35`,
        padding: 14,
        shadowColor: tint,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.2,
        shadowRadius: 20,
        elevation: 8,
      }}
    >
      {/* Status bar strip */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: 10,
        }}
      >
        <Text style={{ color: 'rgba(165,243,252,0.35)', fontSize: 8 }}>9:41 AM</Text>
        <Text style={{ color: 'rgba(165,243,252,0.35)', fontSize: 8 }}>● ● ●</Text>
      </View>
      {children}
    </View>
  );
}

// ─── Slide data ───────────────────────────────────────────────────────────────

const SLIDES: Slide[] = [
  {
    id: 'welcome',
    badge: null,
    tint: TEAL,
    title: 'Welcome to\nReel-Smart',
    subtitle: 'Your AI-powered fishing companion. Swipe through to see everything packed inside.',
    bullets: undefined,
    MockupComponent: WelcomeMockup,
  },
  {
    id: 'home',
    badge: 'FREE',
    tint: '#38BDF8',
    title: 'Your Fishing\nCommand Center',
    subtitle: 'The home dashboard puts every feature one tap away — weather, map, tools and more.',
    bullets: [
      { text: 'Live fishing score at a glance' },
      { text: 'Quick-action tiles for every tool' },
      { text: 'Weather & moon overview' },
    ],
    MockupComponent: HomeMockup,
  },
  {
    id: 'identify',
    badge: 'PRO',
    tint: TEAL,
    title: 'AI Fish\nIdentification',
    subtitle:
      'Snap a photo of any catch. Our AI instantly names the species and shows local size limits.',
    bullets: [
      { text: 'Powered by Google Vision AI' },
      { text: 'Species name + regulations in seconds' },
      { text: 'Works on freshwater & saltwater fish' },
    ],
    MockupComponent: FishIdMockup,
  },
  {
    id: 'map',
    badge: 'PRO',
    tint: '#34D399',
    title: 'GPS Fishing\nMap',
    subtitle:
      'Drop pins on your favorite spots, find boat ramps, and log every catch with GPS coordinates.',
    bullets: [
      { text: 'Log catches with exact GPS location' },
      { text: 'Nearby hotspots & boat ramps' },
      { text: 'Your personal spot archive' },
    ],
    MockupComponent: MapMockup,
  },
  {
    id: 'conditions',
    badge: 'PRO',
    tint: '#38BDF8',
    title: 'Perfect\nConditions',
    subtitle:
      'Tides, weather, wind speed, and a smart fishing score — so you always know the best time to go.',
    bullets: [
      { text: 'Daily fishing score (0–100)' },
      { text: 'Live tides & hyper-local weather' },
      { text: '7-day forecast with daily scores' },
    ],
    MockupComponent: ConditionsMockup,
  },
  {
    id: 'solunar',
    badge: 'PRO',
    tint: '#FCD34D',
    title: 'Solunar\nFeed Times',
    subtitle:
      'Know exactly when fish are most active. Major and minor feeding windows updated daily.',
    bullets: [
      { text: 'Moon phase & solunar peak windows' },
      { text: 'Major & minor activity windows' },
      { text: 'Best time of day to be on the water' },
    ],
    MockupComponent: ConditionsMockup,
  },
  {
    id: 'catches',
    badge: 'FREE',
    tint: '#A78BFA',
    title: 'Catch Log &\nFishing Diary',
    subtitle:
      'Record every fish with a photo, species, weight, and length. Free users get 3 catches.',
    bullets: [
      { text: 'Free: log up to 3 catches' },
      { text: 'Pro: unlimited catch history', sub: 'Sync across devices' },
      { text: 'Photo + GPS + species tags' },
    ],
    MockupComponent: CatchMockup,
  },
  {
    id: 'community',
    badge: 'FREE',
    tint: '#34D399',
    title: 'Community\n& Fishing Tips',
    subtitle:
      'Join thousands of anglers. Share tips, browse catches, and learn from the community.',
    bullets: [
      { text: 'Post tips & photos with other anglers' },
      { text: 'Like & comment on community posts' },
      { text: 'Browse the live community feed' },
    ],
    MockupComponent: CommunityMockup,
  },
  {
    id: 'species',
    badge: 'PRO',
    tint: '#A78BFA',
    title: 'Species\nGuide',
    subtitle:
      'An interactive encyclopedia of 50+ fish species — habitat, best bait, ID tips, and records.',
    bullets: [
      { text: 'Freshwater & saltwater species' },
      { text: 'Best bait, seasons & habitat info' },
      { text: 'World record sizes & fun facts' },
    ],
    MockupComponent: SpeciesMockup,
  },
  {
    id: 'regulations',
    badge: 'PRO',
    tint: '#FCD34D',
    title: 'Fishing\nRegulations',
    subtitle:
      'State-by-state rules, bag limits, size minimums, and license requirements — always up to date.',
    bullets: [
      { text: 'Regulations by state & species' },
      { text: 'Size limits, bag limits, open seasons' },
      { text: 'License info for your location' },
    ],
    MockupComponent: RegulationsMockup,
  },
  {
    id: 'achievements',
    badge: 'PRO',
    tint: '#F87171',
    title: 'Achievements\n& Milestones',
    subtitle:
      'Unlock badges as you fish — first catch, 10 species, big fish, and streak milestones.',
    bullets: [
      { text: 'Unlock badges for your milestones' },
      { text: 'Track your angler progression' },
      { text: 'Share achievements with the community' },
    ],
    MockupComponent: AchievementsMockup,
  },
  {
    id: 'pro',
    badge: 'PRO',
    tint: TEAL,
    title: 'Unlock\nEverything',
    subtitle:
      'Go Pro and get unlimited AI ID, maps, tides, solunar, regulations, and more — for less than a pack of bait.',
    bullets: [
      { text: 'All features unlocked instantly' },
      { text: 'Monthly or annual — cancel anytime' },
      { text: 'Restore purchases across devices' },
    ],
    MockupComponent: ProMockup,
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function markOnboardingDone() {
  try {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
  } catch {}
}

// ─── SlideView ────────────────────────────────────────────────────────────────

function SlideView({ item, isActive }: { item: Slide; isActive: boolean }) {
  const scaleAnim = useRef(new Animated.Value(isActive ? 1 : 0.88)).current;
  const opacityAnim = useRef(new Animated.Value(isActive ? 1 : 0.35)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: isActive ? 1 : 0.88,
        useNativeDriver: true,
        tension: 50,
        friction: 8,
      }),
      Animated.timing(opacityAnim, {
        toValue: isActive ? 1 : 0.35,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start();
  }, [isActive, scaleAnim, opacityAnim]);

  const { MockupComponent } = item;
  const isPro = item.badge === 'PRO';

  return (
    <Animated.View
      style={{
        width: SW,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 24,
        gap: 20,
        transform: [{ scale: scaleAnim }],
        opacity: opacityAnim,
      }}
    >
      {/* Badge pill */}
      {item.badge && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            backgroundColor: isPro ? 'rgba(13,148,136,0.25)' : 'rgba(52,211,153,0.18)',
            borderRadius: 20,
            paddingHorizontal: 14,
            paddingVertical: 5,
            borderWidth: 1,
            borderColor: isPro ? `${item.tint}55` : 'rgba(52,211,153,0.4)',
          }}
        >
          {isPro ? (
            <Star size={12} color={item.tint} fill={item.tint} />
          ) : (
            <CheckCircle size={12} color="#34D399" />
          )}
          <Text
            style={{
              color: isPro ? item.tint : '#34D399',
              fontSize: 11,
              fontWeight: '800',
              letterSpacing: 1.2,
            }}
          >
            {isPro ? 'PRO FEATURE' : 'FREE FEATURE'}
          </Text>
          {isPro && <Lock size={10} color={`${item.tint}88`} />}
        </View>
      )}

      {/* Mockup area */}
      <MockupComponent tint={item.tint} />

      {/* Text block */}
      <View style={{ alignItems: 'center', gap: 10, width: '100%' }}>
        <Text
          style={{
            fontSize: 28,
            fontWeight: '900',
            color: '#FFFFFF',
            textAlign: 'center',
            lineHeight: 34,
            letterSpacing: -0.5,
          }}
        >
          {item.title}
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: 'rgba(165,243,252,0.65)',
            textAlign: 'center',
            lineHeight: 21,
            maxWidth: 300,
          }}
        >
          {item.subtitle}
        </Text>

        {/* Bullet points */}
        {item.bullets && (
          <View
            style={{
              backgroundColor: 'rgba(8,22,48,0.7)',
              borderRadius: 14,
              padding: 14,
              gap: 8,
              width: '100%',
              borderWidth: 1,
              borderColor: `${item.tint}20`,
            }}
          >
            {item.bullets.map((b, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                <View
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    backgroundColor: `${item.tint}20`,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: 1,
                  }}
                >
                  <Text style={{ color: item.tint, fontSize: 9, fontWeight: '900' }}>✓</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{ color: '#E2E8F0', fontSize: 13, fontWeight: '600', lineHeight: 18 }}
                  >
                    {b.text}
                  </Text>
                  {b.sub && (
                    <Text style={{ color: 'rgba(165,243,252,0.45)', fontSize: 11, marginTop: 1 }}>
                      {b.sub}
                    </Text>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </Animated.View>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const [activeIndex, setActiveIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const scrollX = useRef(new Animated.Value(0)).current;

  // Dot animation values — one per slide
  const dotAnims = useRef(SLIDES.map((_, i) => new Animated.Value(i === 0 ? 1 : 0))).current;

  const updateDots = useCallback(
    (index: number) => {
      dotAnims.forEach((anim, i) => {
        Animated.timing(anim, {
          toValue: i === index ? 1 : 0,
          duration: 200,
          useNativeDriver: false,
        }).start();
      });
    },
    [dotAnims]
  );

  const onMomentumScrollEnd = useCallback(
    (e: { nativeEvent: { contentOffset: { x: number } } }) => {
      const newIndex = Math.round(e.nativeEvent.contentOffset.x / SW);
      if (newIndex !== activeIndex) {
        setActiveIndex(newIndex);
        updateDots(newIndex);
      }
    },
    [activeIndex, updateDots]
  );

  const goNext = useCallback(async () => {
    const nextIndex = activeIndex + 1;
    if (nextIndex < SLIDES.length) {
      flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
      setActiveIndex(nextIndex);
      updateDots(nextIndex);
    } else {
      await markOnboardingDone();
      router.replace('/home' as any);
    }
  }, [activeIndex, updateDots]);

  const goToPaywall = useCallback(async () => {
    await markOnboardingDone();
    router.replace('/paywall' as any);
  }, []);

  const skip = useCallback(async () => {
    await markOnboardingDone();
    router.replace('/home' as any);
  }, []);

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<Slide>) => (
      <SlideView item={item} isActive={index === activeIndex} />
    ),
    [activeIndex]
  );

  const isLast = activeIndex === SLIDES.length - 1;
  const currentSlide = SLIDES[activeIndex];

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <StatusBar style="light" />

      {/* Background image */}
      <Image
        source={{ uri: UNDERWATER_BG }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        contentFit="cover"
      />
      {/* Dark overlay */}
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(4,11,28,0.75)',
        }}
      />

      {/* Glow accent behind mockup area */}
      <View
        style={{
          position: 'absolute',
          top: '18%',
          left: '20%',
          right: '20%',
          height: 200,
          borderRadius: 200,
          backgroundColor: currentSlide.tint,
          opacity: 0.07,
          transform: [{ scaleX: 2 }],
        }}
      />

      {/* Skip button */}
      <TouchableOpacity
        onPress={skip}
        style={{
          position: 'absolute',
          top: insets.top + 12,
          right: 20,
          zIndex: 10,
          paddingHorizontal: 14,
          paddingVertical: 6,
          borderRadius: 20,
          backgroundColor: 'rgba(45,212,191,0.12)',
          borderWidth: 1,
          borderColor: 'rgba(45,212,191,0.25)',
        }}
      >
        <Text style={{ color: 'rgba(165,243,252,0.7)', fontSize: 13, fontWeight: '700' }}>
          Skip
        </Text>
      </TouchableOpacity>

      {/* Progress bar */}
      <View
        style={{
          position: 'absolute',
          top: insets.top + 10,
          left: 20,
          right: 80,
          height: 3,
          backgroundColor: 'rgba(45,212,191,0.15)',
          borderRadius: 2,
          zIndex: 10,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            width: `${((activeIndex + 1) / SLIDES.length) * 100}%`,
            height: '100%',
            backgroundColor: currentSlide.tint,
            borderRadius: 2,
          }}
        />
      </View>

      {/* Slides */}
      {/* Each slide contains an animated feature mockup; keep the initial render window small. */}
      <FlatList
        ref={flatListRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onMomentumScrollEnd}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
          useNativeDriver: false,
        })}
        initialNumToRender={1}
        maxToRenderPerBatch={1}
        updateCellsBatchingPeriod={50}
        windowSize={3}
        style={{ flex: 1 }}
        contentContainerStyle={{
          alignItems: 'center',
          paddingTop: insets.top + 36,
          paddingBottom: 20,
        }}
      />

      {/* Bottom controls */}
      <View
        style={{
          paddingBottom: insets.bottom + 16,
          paddingHorizontal: 28,
          gap: 16,
          alignItems: 'center',
        }}
      >
        {/* Dot indicators */}
        <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
          {SLIDES.map((slide, i) => (
            <Animated.View
              key={slide.id}
              style={{
                height: 6,
                borderRadius: 3,
                backgroundColor: dotAnims[i].interpolate({
                  inputRange: [0, 1],
                  outputRange: ['rgba(45,212,191,0.25)', slide.tint],
                }),
                width: dotAnims[i].interpolate({
                  inputRange: [0, 1],
                  outputRange: [6, 22],
                }),
              }}
            />
          ))}
        </View>

        {/* CTA button */}
        {isLast ? (
          <View style={{ width: '100%', gap: 10 }}>
            <TouchableOpacity
              onPress={goToPaywall}
              activeOpacity={0.85}
              style={{
                backgroundColor: currentSlide.tint,
                borderRadius: 28,
                paddingVertical: 16,
                alignItems: 'center',
                flexDirection: 'row',
                justifyContent: 'center',
                gap: 8,
                shadowColor: currentSlide.tint,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.45,
                shadowRadius: 14,
                elevation: 8,
              }}
            >
              <Star size={18} color="#040B1C" fill="#040B1C" />
              <Text
                style={{ color: '#040B1C', fontSize: 17, fontWeight: '900', letterSpacing: 0.2 }}
              >
                Unlock Pro
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={skip}
              activeOpacity={0.7}
              style={{ alignItems: 'center', paddingVertical: 6 }}
            >
              <Text style={{ color: 'rgba(165,243,252,0.45)', fontSize: 13, fontWeight: '600' }}>
                Continue with free plan
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            onPress={goNext}
            activeOpacity={0.85}
            style={{
              backgroundColor: currentSlide.tint,
              borderRadius: 28,
              paddingVertical: 16,
              paddingHorizontal: 52,
              alignItems: 'center',
              flexDirection: 'row',
              justifyContent: 'center',
              gap: 8,
              width: '100%',
              shadowColor: currentSlide.tint,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.4,
              shadowRadius: 12,
              elevation: 6,
            }}
          >
            <Text style={{ color: '#040B1C', fontSize: 17, fontWeight: '900', letterSpacing: 0.2 }}>
              {activeIndex === 0 ? "Let's Go" : 'Next'}
            </Text>
            <ChevronRight size={20} color="#040B1C" strokeWidth={3} />
          </TouchableOpacity>
        )}
      </View>

      {/* Slide counter */}
      <View style={{ position: 'absolute', bottom: insets.bottom + 120, right: 24 }}>
        <Text style={{ color: 'rgba(165,243,252,0.25)', fontSize: 11, fontWeight: '700' }}>
          {activeIndex + 1}/{SLIDES.length}
        </Text>
      </View>
    </View>
  );
}
