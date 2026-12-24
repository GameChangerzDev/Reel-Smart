import React, { useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@/utils/useTheme';

type Candidate = { species: string; scientific_name?: string; confidence?: string };

interface Props {
  species: string;
  alternatives?: Candidate[];
  uncertaintyNote?: string;
  onCorrect: (species: string, scientificName: string) => void;
}

/** Other likely species, a way to correct the result, and the harvest caveat. */
export default function SpeciesCorrection({
  species,
  alternatives,
  uncertaintyNote,
  onCorrect,
}: Props) {
  const { colors } = useTheme();
  const [typed, setTyped] = useState('');
  const others = (alternatives ?? []).filter((candidate) => candidate.species !== species);
  const chip = {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  };
  const submit = () => {
    const name = typed.trim();
    if (!name) return;
    onCorrect(name, '');
    setTyped('');
  };

  return (
    <View style={{ marginTop: 14, gap: 8 }}>
      {uncertaintyNote ? (
        <Text style={{ color: colors.cardText, fontSize: 13, lineHeight: 19 }}>
          {uncertaintyNote}
        </Text>
      ) : null}
      <Text style={{ color: colors.cardText, fontSize: 13, fontWeight: '800' }}>
        Not the right fish?
      </Text>
      {others.map((candidate) => (
        <TouchableOpacity
          key={candidate.species}
          accessibilityRole="button"
          onPress={() => onCorrect(candidate.species, candidate.scientific_name ?? '')}
          style={chip}
        >
          <Text style={{ color: colors.cardText, fontSize: 14, fontWeight: '700' }}>
            {candidate.species}
          </Text>
          <Text style={{ color: colors.cardTextMuted, fontSize: 12 }}>
            {[candidate.scientific_name, candidate.confidence && `${candidate.confidence} confidence`]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </TouchableOpacity>
      ))}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput
          value={typed}
          onChangeText={setTyped}
          onSubmitEditing={submit}
          maxLength={80}
          placeholder="Type the species"
          placeholderTextColor={colors.cardTextMuted}
          style={[chip, { flex: 1, color: colors.cardText }]}
        />
        <TouchableOpacity accessibilityRole="button" onPress={submit} style={chip}>
          <Text style={{ color: colors.cardText, fontWeight: '700' }}>Correct</Text>
        </TouchableOpacity>
      </View>
      <Text style={{ color: colors.cardTextMuted, fontSize: 12, lineHeight: 18 }}>
        Identifying a fish does not mean you may keep it. Check the official fishing authority where
        you are fishing.
      </Text>
    </View>
  );
}
