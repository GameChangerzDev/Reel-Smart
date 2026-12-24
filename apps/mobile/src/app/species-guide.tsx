import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  Search,
  BookOpen,
  ChevronRight,
  Waves,
  Droplets,
  LayoutGrid,
  List,
} from 'lucide-react-native';
import { FRESHWATER_SPECIES, SALTWATER_SPECIES, type Species } from '@/data/species';
import { useInAppPurchase } from '@/utils/iap';
import BottomNavBar from '@/components/BottomNavBar';
import RisingBubbles from '@/components/RisingBubbles';
import CoralBackground from '@/components/CoralBackground';
import { useTheme } from '@/utils/useTheme';

const UNDERWATER_BG = require('../../assets/images/underwater-reef.jpg');
const PRO_BADGE_URL =
  `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/259f7140-6eba-462a-ac06-4668a8cd8a95.png`;

const ALL = [...FRESHWATER_SPECIES, ...SALTWATER_SPECIES];

function SpeciesGridCard({ item, onPress }: { item: Species; onPress: () => void }) {
  const { isDark, colors } = useTheme();
  const isSalt = item.waterType === 'Saltwater';
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        width: '48.5%',
        marginBottom: 12,
        backgroundColor: colors.card,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.cardBorder,
        overflow: 'hidden',
      }}
    >
      <View style={{ height: 130, position: 'relative' }}>
        <Image
          source={{ uri: item.imageUrl }}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
        />
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.25)',
          }}
        />
        {/* Water type badge */}
        <View
          style={{
            position: 'absolute',
            top: 8,
            left: 8,
            backgroundColor: isSalt ? 'rgba(37,99,235,0.85)' : 'rgba(5,120,80,0.85)',
            borderRadius: 999,
            paddingHorizontal: 7,
            paddingVertical: 3,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 3,
          }}
        >
          {isSalt ? <Waves size={9} color="#FFF" /> : <Droplets size={9} color="#FFF" />}
          <Text style={{ fontSize: 9, fontWeight: '700', color: colors.cardText, }}>
            {isSalt ? 'SALT' : 'FRESH'}
          </Text>
        </View>
        {/* Emoji */}
        <Text style={{ position: 'absolute', top: 6, right: 8, fontSize: 18 }}>{item.emoji}</Text>
      </View>
      <View style={{ padding: 10 }}>
        <Text
          style={{ fontSize: 13, fontWeight: '800', color: colors.cardText, lineHeight: 18 }}
          numberOfLines={1}
        >
          {item.name}
        </Text>
        <Text
          style={{
            fontSize: 10,
            color: colors.cardTextMuted,
            fontStyle: 'italic',
            marginTop: 1,
          }}
          numberOfLines={1}
        >
          {item.scientificName}
        </Text>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 6,
          }}
        >
          <Text style={{ fontSize: 10, color: colors.cardTextMuted, }}>
            {item.averageSize.weight}
          </Text>
          <View
            style={{
              backgroundColor: colors.inputBg,
              borderRadius: 999,
              paddingHorizontal: 6,
              paddingVertical: 2,
              borderWidth: 1,
              borderColor: colors.cardBorder,
            }}
          >
            <Text style={{ fontSize: 8, color: colors.teal, fontWeight: '700' }}>
              {item.bestSeason[0]?.toUpperCase()}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function SpeciesRow({ item, onPress }: { item: Species; onPress: () => void }) {
  const { isDark, colors } = useTheme();
  const isSalt = item.waterType === 'Saltwater';
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.card,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.cardBorder,
        padding: 12,
        marginBottom: 10,
      }}
    >
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 12,
          overflow: 'hidden',
          marginRight: 14,
          borderWidth: 1,
          borderColor: colors.cardBorder,
        }}
      >
        <Image
          source={{ uri: item.imageUrl }}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
        />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, fontWeight: '800', color: colors.cardText, }}>{item.name}</Text>
        <Text
          style={{
            fontSize: 11,
            color: colors.cardTextMuted,
            fontStyle: 'italic',
            marginTop: 1,
          }}
        >
          {item.scientificName}
        </Text>
        <View
          style={{
            flexDirection: 'row',
            gap: 6,
            marginTop: 5,
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <View
            style={{
              backgroundColor: isSalt ? 'rgba(37,99,235,0.3)' : 'rgba(5,150,105,0.3)',
              borderRadius: 999,
              paddingHorizontal: 7,
              paddingVertical: 2,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              borderWidth: 1,
              borderColor: isSalt ? 'rgba(59,130,246,0.4)' : 'rgba(52,211,153,0.4)',
            }}
          >
            {isSalt ? <Waves size={9} color="#38BDF8" /> : <Droplets size={9} color="#34D399" />}
            <Text style={{ fontSize: 9, fontWeight: '700', color: isSalt ? '#38BDF8' : '#34D399' }}>
              {item.waterType}
            </Text>
          </View>
          <Text style={{ fontSize: 10, color: colors.cardTextMuted, }}>
            Avg: {item.averageSize.weight}
          </Text>
          <View
            style={{
              backgroundColor: colors.inputBg,
              borderRadius: 999,
              paddingHorizontal: 7,
              paddingVertical: 2,
              borderWidth: 1,
              borderColor: colors.cardBorder,
            }}
          >
            <Text style={{ fontSize: 9, fontWeight: '600', color: colors.cardTextMuted, }}>
              {item.conservationStatus}
            </Text>
          </View>
        </View>
      </View>
      <ChevronRight size={18} color="rgba(255,255,255,0.3)" />
    </TouchableOpacity>
  );
}

export default function SpeciesGuideScreen() {
  const { isDark, colors } = useTheme();
  const tealLight = colors.teal;
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isSubscribed } = useInAppPurchase();
  const [tab, setTab] = useState<'All' | 'Freshwater' | 'Saltwater'>('All');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const filtered = ALL.filter((s) => {
    const matchesTab = tab === 'All' || s.waterType === tab;
    const matchesSearch =
      !search ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.scientificName.toLowerCase().includes(search.toLowerCase()) ||
      s.preferredBait.some((b) => b.toLowerCase().includes(search.toLowerCase()));
    return matchesTab && matchesSearch;
  });

  return (
    <View style={[styles.bg, { backgroundColor: colors.bg }]}>
      {isDark ? (
        <>
          <Image source={UNDERWATER_BG} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" pointerEvents="none" />
          <View style={[StyleSheet.absoluteFill, styles.overlay]} pointerEvents="none" />
          <RisingBubbles />
        </>
      ) : <CoralBackground />}


      {/* Header — no logo on premium screens */}
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 16 }}>
        <View
          style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}
        >
          {/* Grid / List toggle — only when subscribed */}
          {isSubscribed && (
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: colors.card,
                borderRadius: 10,
                padding: 3,
                borderWidth: 1,
                borderColor: colors.cardBorder,
              }}
            >
              <TouchableOpacity
                onPress={() => setViewMode('grid')}
                style={{
                  padding: 7,
                  borderRadius: 8,
                  backgroundColor: viewMode === 'grid' ? (isDark ? 'rgba(45,212,191,0.25)' : '#D7EFEB') : 'transparent',
                }}
              >
                <LayoutGrid
                  size={16}
                  color={viewMode === 'grid' ? tealLight : 'rgba(255,255,255,0.4)'}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setViewMode('list')}
                style={{
                  padding: 7,
                  borderRadius: 8,
                  backgroundColor: viewMode === 'list' ? (isDark ? 'rgba(45,212,191,0.25)' : '#D7EFEB') : 'transparent',
                }}
              >
                <List size={16} color={viewMode === 'list' ? tealLight : 'rgba(255,255,255,0.4)'} />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Search bar */}
        {isSubscribed && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.inputBg,
              borderRadius: 10,
              paddingHorizontal: 12,
              marginTop: 14,
              borderWidth: 1,
              borderColor: colors.cardBorder,
            }}
          >
            <Search size={16} color={tealLight} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search species or bait..."
              placeholderTextColor={colors.textMuted}
              style={{
                flex: 1,
                color: colors.cardText,
                paddingVertical: 10,
                marginLeft: 8,
                fontSize: 14,
              }}
            />
          </View>
        )}
      </View>

      {/* Filter tabs */}
      {isSubscribed && (
        <View
          style={{
            flexDirection: 'row',
            marginHorizontal: 16,
            marginBottom: 14,
            backgroundColor: colors.card,
            borderRadius: 10,
            padding: 4,
            borderWidth: 1,
            borderColor: colors.cardBorder,
          }}
        >
          {(['All', 'Freshwater', 'Saltwater'] as const).map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setTab(t)}
              style={{
                flex: 1,
                paddingVertical: 8,
                borderRadius: 8,
                backgroundColor: tab === t ? (isDark ? 'rgba(45,212,191,0.22)' : '#D7EFEB') : 'transparent',
                alignItems: 'center',
                borderWidth: tab === t ? 1 : 0,
                borderColor: colors.cardBorder,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: tab === t ? tealLight : colors.cardTextMuted,
                }}
              >
                {t}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Gate species content behind Pro */}
      {!isSubscribed ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 }}>
          <View
            style={{
              backgroundColor: colors.card,
              borderRadius: 24,
              padding: 32,
              alignItems: 'center',
              borderWidth: 1.5,
              borderColor: 'rgba(245,158,11,0.55)',
              width: '100%',
              shadowColor: '#F59E0B',
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.45,
              shadowRadius: 24,
              elevation: 10,
            }}
          >
            <Image
              source={{ uri: PRO_BADGE_URL }}
              style={{ width: 64, height: 64, marginBottom: 16 }}
              contentFit="contain"
            />
            {/* "Reel-Smart Pro" gold pill capsule */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 7,
                backgroundColor: isDark ? 'rgba(245,158,11,0.18)' : '#FFF4D6',
                borderRadius: 999,
                paddingHorizontal: 16,
                paddingVertical: 7,
                borderWidth: 1.5,
                borderColor: 'rgba(245,158,11,0.7)',
                marginBottom: 8,
                shadowColor: '#F59E0B',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.4,
                shadowRadius: 10,
                elevation: 6,
              }}
            >
              <Image
                source={{ uri: PRO_BADGE_URL }}
                style={{ width: 18, height: 18 }}
                contentFit="contain"
              />
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: '900',
                  color: '#F59E0B',
                  letterSpacing: 0.5,
                  textShadowColor: 'rgba(245,158,11,0.55)',
                  textShadowOffset: { width: 0, height: 0 },
                  textShadowRadius: 8,
                }}
              >
                Reel-Smart Pro
              </Text>
            </View>
            <Text
              style={{
                fontSize: 14,
                fontWeight: '700',
                color: colors.cardText,
                marginBottom: 12,
                textAlign: 'center',
              }}
            >
              Species Guide
            </Text>
            <Text
              style={{
                fontSize: 13,
                color: colors.cardTextMuted,
                textAlign: 'center',
                lineHeight: 20,
                marginBottom: 24,
              }}
            >
              Upgrade to Reel-Smart Pro to browse all {ALL.length} species with photos, ID tips,
              preferred bait, and local regulations.
            </Text>
            <TouchableOpacity
              onPress={() => router.push('/paywall' as any)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                backgroundColor: isDark ? 'rgba(245,158,11,0.18)' : '#FFF4D6',
                borderRadius: 999,
                paddingHorizontal: 28,
                paddingVertical: 14,
                borderWidth: 1.5,
                borderColor: 'rgba(245,158,11,0.7)',
                shadowColor: '#F59E0B',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.35,
                shadowRadius: 12,
                elevation: 6,
              }}
            >
              <Image
                source={{ uri: PRO_BADGE_URL }}
                style={{ width: 22, height: 22 }}
                contentFit="contain"
              />
              <Text
                style={{ color: '#FCD34D', fontWeight: '900', fontSize: 15, letterSpacing: 0.3 }}
              >
                Unlock Species Guide
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 90 }}
        >
          {filtered.length === 0 ? (
            <View style={{ alignItems: 'center', paddingTop: 40 }}>
              <BookOpen size={40} color="rgba(45,212,191,0.5)" />
              <Text style={{ color: colors.cardTextMuted, fontSize: 15, marginTop: 12 }}>
                No species found
              </Text>
            </View>
          ) : viewMode === 'grid' ? (
            <View
              style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}
            >
              {filtered.map((s) => (
                <SpeciesGridCard
                  key={s.id}
                  item={s}
                  onPress={() => router.push(`/species/${s.id}` as any)}
                />
              ))}
            </View>
          ) : (
            filtered.map((s) => (
              <SpeciesRow
                key={s.id}
                item={s}
                onPress={() => router.push(`/species/${s.id}` as any)}
              />
            ))
          )}
        </ScrollView>
      )}
      <BottomNavBar />
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#040B1C' },
  overlay: { backgroundColor: 'rgba(4, 11, 28, 0.52)' },
});
