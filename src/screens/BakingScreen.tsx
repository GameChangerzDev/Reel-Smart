import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Image, StyleSheet, ActivityIndicator } from 'react-native';
import { GeminiService } from '@/services/GeminiService';

const IMAGES = [
  { id: 0, uri: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400' },
  { id: 1, uri: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=400' },
  { id: 2, uri: 'https://images.unsplash.com/photo-1517433367423-c7e5b0f35086?w=400' },
];

export default function BakingScreen({ onSignOut }: { onSignOut: () => void }) {
  const [selectedImage, setSelectedImage] = useState(0);
  const [prompt, setPrompt] = useState('What should I bake?');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGo = async () => {
    setLoading(true);
    try {
      const response = await GeminiService.generateBakingIdea(prompt);
      setResult(response);
    } catch (error: any) {
      setResult("Error: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Baking AI Helper</Text>
        <TouchableOpacity onPress={onSignOut}>
          <Text style={styles.signOut}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imageRow}>
        {IMAGES.map((img) => (
          <TouchableOpacity
            key={img.id}
            onPress={() => setSelectedImage(img.id)}
            style={[styles.imageWrapper, selectedImage === img.id && styles.selectedImage]}
          >
            <Image source={{ uri: img.uri }} style={styles.image} />
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={prompt}
          onChangeText={setPrompt}
          placeholder="Ask something..."
        />
        <TouchableOpacity style={styles.goButton} onPress={handleGo} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.goButtonText}>GO</Text>}
        </TouchableOpacity>
      </View>

      <View style={styles.resultContainer}>
        <Text style={styles.resultText}>{result}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f8f8',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  signOut: {
    color: 'red',
  },
  imageRow: {
    padding: 10,
  },
  imageWrapper: {
    marginRight: 10,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: 'transparent',
  },
  selectedImage: {
    borderColor: '#007AFF',
  },
  image: {
    width: 150,
    height: 150,
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 20,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    marginRight: 10,
  },
  goButton: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    width: 60,
    alignItems: 'center',
  },
  goButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  resultContainer: {
    padding: 20,
  },
  resultText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#333',
  },
});
