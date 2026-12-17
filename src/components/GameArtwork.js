import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

const ART = {
  'deception-around-us': { accent: '#F17BAA', dark: '#5A315E', mark: 'D', label: 'DECEPTION' },
  fishpond: { accent: '#45C9D9', dark: '#1E5968', mark: 'F', label: 'FISHPOND' },
  'guess-the-imposter': { accent: '#F6AE62', dark: '#74512D', mark: 'I', label: 'IMPOSTER' },
};

export default function GameArtwork({ slug, title, size = 86 }) {
  const normalized = String(slug || '').toLowerCase();
  const art = Object.prototype.hasOwnProperty.call(ART, normalized)
    ? ART[normalized]
    : { accent: '#9B72F2', dark: '#503D79', mark: String(title || 'G').charAt(0).toUpperCase(), label: 'GAME' };

  return (
    <View
      style={[
        styles.art,
        {
          width: size,
          height: size,
          borderRadius: Math.max(18, size * 0.22),
          backgroundColor: art.dark,
          borderColor: art.accent,
        },
      ]}
    >
      <View style={[styles.orb, { backgroundColor: art.accent, right: -size * 0.12, top: -size * 0.12, width: size * 0.48, height: size * 0.48 }]} />
      <View style={[styles.markWrap, { borderColor: art.accent }]}>
        <Text style={[styles.mark, { color: art.accent }]}>{art.mark}</Text>
      </View>
      <Text numberOfLines={1} style={styles.label}>{art.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  art: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  orb: {
    position: 'absolute',
    borderRadius: 999,
    opacity: 0.28,
  },
  markWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 3,
    backgroundColor: 'rgba(20,22,37,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: {
    fontFamily: 'Inter-ExtraBold',
    fontSize: 20,
  },
  label: {
    position: 'absolute',
    bottom: 7,
    color: '#F5F5FA',
    fontFamily: 'Inter-Bold',
    fontSize: 7,
    letterSpacing: 0.8,
  },
});
