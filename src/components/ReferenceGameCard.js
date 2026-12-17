import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import GameArtwork from './GameArtwork';

export default function ReferenceGameCard({ game, onPress, onPlay }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <GameArtwork slug={game?.slug} title={game?.name} size={70} />
      <View style={styles.copy}>
        <Text numberOfLines={1} style={styles.title}>{game?.name || 'Game'}</Text>
        <Text numberOfLines={1} style={styles.description}>
          {game?.description || 'Ready to play'}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Play ${game?.name}`}
        onPress={onPlay}
        style={({ pressed }) => [styles.play, pressed && styles.playPressed]}
      >
        <Text style={styles.playText}>›</Text>
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 84,
    borderRadius: 20,
    backgroundColor: '#25293B',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    gap: 10,
  },
  pressed: {
    opacity: 0.88,
  },
  copy: {
    flex: 1,
  },
  title: {
    color: '#F5F5FA',
    fontFamily: 'Inter-ExtraBold',
    fontSize: 15,
  },
  description: {
    color: '#A6A9BA',
    fontFamily: 'Inter',
    fontSize: 11,
    marginTop: 3,
  },
  play: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: '#6976F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playPressed: {
    opacity: 0.82,
  },
  playText: {
    color: '#FFFFFF',
    fontSize: 30,
    lineHeight: 32,
    marginTop: -3,
  },
});
