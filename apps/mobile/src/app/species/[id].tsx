import React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Ruler, Weight, MapPin, Fish, Clock, Sun, AlertCircle, Leaf } from 'lucide-react-native';
import { getSpeciesById } from '@/data/species';
import { useTheme } from '@/utils/useTheme';
import CoralBackground from '@/components/CoralBackground';

const UNDERWATER_BG = require('../../../assets/images/underwater-reef.jpg');

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderColor: colors.cardBorder,
      }}
    >
      <View style={{ marginRight: 12, marginTop: 1 }}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontSize: 10,
            color: colors.teal,
            fontWeight: '700',
            textTransform: 'uppercase',
            letterSpacing: 0.5,
            marginBottom: 3,
          }}
        >
          {label}
        </Text>
        <Text style={{ fontSize: 14, color: colors.cardText, lineHeight: 20 }}>
          {value}
        </Text>
      </View>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ marginHorizontal: 16, marginBottom: 22 }}>
      <Text style={{ fontSize: 15, fontWeight: '700', color: colors.cardText, marginBottom: 10 }}>
        {title}
      </Text>
      <View
        style={{
          backgroundColor: colors.card,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: colors.cardBorder,
          overflow: 'hidden',
        }}
      >
        {children}
      </View>
    </View>
  );
}

export default function SpeciesDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const species = getSpeciesById(id);

  if (!species) {
    return (
      <View
        style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg }}
      >
        {isDark ? (
          <>
            <Image source={UNDERWATER_BG} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} contentFit="cover" />
            <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(4,11,28,0.56)' }} />
          </>
        ) : (
          <CoralBackground />
        )}
        <Text style={{ color: colors.textMuted }}>Species not found.</Text>
      </View>
    );
  }

  const conservationColor =
    species.conservationStatus === 'Least Concern' || species.conservationStatus === 'Stable'
      ? '#34D399'
      : species.conservationStatus === 'Near Threatened' ||
          species.conservationStatus === 'Regulated'
        ? '#FCD34D'
        : '#F87171';

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {isDark ? (
        <>
          <Image source={UNDERWATER_BG} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} contentFit="cover" cachePolicy="memory-disk" />
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(4,11,28,0.56)' }} />
        </>
      ) : (
        <CoralBackground />
      )}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
      >
        {/* Hero image */}
        <View style={{ height: 280, position: 'relative' }}>
          <Image
            source={{ uri: species.imageUrl }}
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
          />
          <View
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: 120,
              backgroundColor: 'rgba(5,16,30,0.7)',
            }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to species guide"
            hitSlop={8}
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace('/species-guide' as any);
              }
            }}
            style={{
              position: 'absolute',
              top: insets.top + 12,
              left: 16,
              width: 44,
              height: 44,
              borderRadius: 22,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(4,11,28,0.76)',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.28)',
              zIndex: 2,
            }}
          >
            <ArrowLeft size={22} color="#FFFFFF" />
          </Pressable>
          {/* Water type badge (top right) */}
          <View
            style={{
              position: 'absolute',
              top: insets.top + 12,
              right: 16,
              backgroundColor:
                species.waterType === 'Saltwater' ? 'rgba(37,99,235,0.8)' : 'rgba(5,150,105,0.8)',
              borderRadius: 999,
              paddingHorizontal: 12,
              paddingVertical: 5,
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>
              {species.waterType.toUpperCase()}
            </Text>
          </View>
          <View style={{ position: 'absolute', bottom: 16, left: 20, right: 20 }}>
            <Text
              style={{ color: '#FFFFFF', fontSize: 26, fontWeight: '800', letterSpacing: -0.5 }}
            >
              {species.name}
            </Text>
            <Text
              style={{
                color: 'rgba(165,243,252,0.8)',
                fontSize: 13,
                fontStyle: 'italic',
                marginTop: 2,
              }}
            >
              {species.scientificName}
            </Text>
          </View>
        </View>

        {/* Description */}
        <View style={{ marginHorizontal: 16, marginTop: 20, marginBottom: 22 }}>
          <Text style={{ fontSize: 14, color: colors.cardText, lineHeight: 22 }}>
            {species.description}
          </Text>
          <View
            style={{
              backgroundColor: species.accentColor + '18',
              borderRadius: 12,
              padding: 14,
              marginTop: 16,
              borderLeftWidth: 3,
              borderLeftColor: species.accentColor,
              borderWidth: 1,
              borderColor: species.accentColor + '35',
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: species.accentColor,
                marginBottom: 4,
              }}
            >
              💡 FUN FACT
            </Text>
            <Text style={{ fontSize: 13, color: colors.cardText, lineHeight: 19 }}>
              {species.funFact}
            </Text>
          </View>
        </View>

        {/* Size stats */}
        <View style={{ marginHorizontal: 16, marginBottom: 22 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: colors.cardText, marginBottom: 10 }}>
            📏 Size Reference
          </Text>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View
              style={{
                flex: 1,
                backgroundColor: colors.card,
                borderRadius: 12,
                padding: 16,
                borderWidth: 1,
                borderColor: colors.cardBorder,
              }}
            >
              <Text
                style={{
                  fontSize: 10,
                  color: colors.teal,
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                }}
              >
                Average Size
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                <Ruler size={14} color={colors.teal} />
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.cardText, marginLeft: 6 }}>
                  {species.averageSize.length}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <Weight size={14} color={colors.teal} />
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.cardText, marginLeft: 6 }}>
                  {species.averageSize.weight}
                </Text>
              </View>
            </View>
            <View
              style={{
                flex: 1,
                backgroundColor: species.accentColor + '18',
                borderRadius: 12,
                padding: 16,
                borderWidth: 1,
                borderColor: species.accentColor + '40',
              }}
            >
              <Text
                style={{
                  fontSize: 10,
                  color: species.accentColor,
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                }}
              >
                🏆 Record Size
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                <Ruler size={14} color={species.accentColor} />
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.cardText, marginLeft: 6 }}>
                  {species.recordSize.length}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <Weight size={14} color={species.accentColor} />
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.cardText, marginLeft: 6 }}>
                  {species.recordSize.weight}
                </Text>
              </View>
              <Text style={{ fontSize: 10, color: colors.cardTextMuted, marginTop: 6 }}>
                {species.recordSize.location} ({species.recordSize.year})
              </Text>
            </View>
          </View>
        </View>

        {/* ID tips */}
        <Section title="🔍 Identification Tips">
          {species.identificationTips.map((tip, i) => (
            <View
              key={i}
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                padding: 14,
                borderBottomWidth: i < species.identificationTips.length - 1 ? 1 : 0,
                borderColor: colors.cardBorder,
              }}
            >
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  backgroundColor: species.accentColor,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                  marginTop: 1,
                }}
              >
                <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>{i + 1}</Text>
              </View>
              <Text
                style={{ flex: 1, fontSize: 14, color: colors.cardText, lineHeight: 20 }}
              >
                {tip}
              </Text>
            </View>
          ))}
        </Section>

        <Section title="🏞️ Habitat">
          <View style={{ padding: 16 }}>
            <InfoRow
              icon={<MapPin size={16} color={colors.teal} />}
              label="Environment"
              value={species.habitat}
            />
          </View>
        </Section>

        <Section title="🎣 Fishing Guide">
          <View style={{ padding: 16 }}>
            <InfoRow
              icon={<Fish size={16} color={colors.teal} />}
              label="Preferred Bait & Lures"
              value={species.preferredBait.join(' · ')}
            />
            <InfoRow
              icon={<Sun size={16} color={colors.teal} />}
              label="Best Season"
              value={species.bestSeason.join(', ')}
            />
            <InfoRow
              icon={<Clock size={16} color={colors.teal} />}
              label="Best Fishing Times"
              value={species.bestTimes.join('\n')}
            />
          </View>
        </Section>

        <Section title="⚖️ Regulations & Conservation">
          <View style={{ padding: 16 }}>
            <InfoRow
              icon={<AlertCircle size={16} color={colors.teal} />}
              label="Regulations"
              value="Size limits, bag limits and seasons depend on where you fish. Check the official fishing authority there before you keep a fish."
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 12 }}>
              <Leaf size={16} color={conservationColor} style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 10,
                    color: colors.teal,
                    fontWeight: '700',
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                    marginBottom: 6,
                  }}
                >
                  Conservation Status
                </Text>
                <View
                  style={{
                    backgroundColor: conservationColor + '25',
                    borderRadius: 999,
                    paddingHorizontal: 10,
                    paddingVertical: 3,
                    alignSelf: 'flex-start',
                    borderWidth: 1,
                    borderColor: conservationColor + '45',
                  }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '700', color: conservationColor }}>
                    {species.conservationStatus}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </Section>
      </ScrollView>
    </View>
  );
}
