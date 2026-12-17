import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

function Character({ color, size = 70, accent, hat = false, left, right, bottom = 25 }) {
  return (
    <View style={[styles.character, { width: size, height: size * 0.92, backgroundColor: color, left, right, bottom }]}>
      {hat && <View style={[styles.hat, { backgroundColor: accent }]} />}
      <View style={[styles.visor, { width: size * 0.66, height: size * 0.28 }]}>
        <View style={styles.visorShine} />
      </View>
      <View style={[styles.leg, styles.legLeft]} />
      <View style={[styles.leg, styles.legRight]} />
      <View style={[styles.backpack, { width: size * 0.22, backgroundColor: accent }]} />
    </View>
  );
}

export default function GameHeroIllustration({ slug, title }) {
  const fishpond = slug === 'fishpond';
  const imposter = slug === 'guess-the-imposter';

  return (
    <View style={styles.stage}>
      <View style={styles.platform} />
      {fishpond ? (
        <>
          <View style={styles.fishBody}>
            <View style={styles.fishEye} />
            <View style={styles.fishTail} />
            <View style={styles.fishFin} />
          </View>
          <View style={styles.bubbleOne} />
          <View style={styles.bubbleTwo} />
        </>
      ) : imposter ? (
        <>
          <Character color="#6976F7" size={74} accent="#A6B0FF" hat left={22} />
          <Character color="#F17BAA" size={58} accent="#FFC2DA" right={18} bottom={28} />
          <View style={styles.wordBubble}>
            <Text style={styles.wordMark}>?</Text>
          </View>
        </>
      ) : (
        <>
          <Character color="#6976F7" size={78} accent="#9DA8FF" hat left={18} />
          <Character color="#F17BAA" size={62} accent="#FFB2D1" right={14} bottom={28} />
          <Character color="#F6AE62" size={54} accent="#FFD49C" left={70} bottom={20} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: 160,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
  },
  platform: {
    position: 'absolute',
    bottom: 18,
    width: 150,
    height: 28,
    borderRadius: 75,
    backgroundColor: 'rgba(105,118,247,0.16)',
  },
  character: {
    position: 'absolute',
    bottom: 25,
    borderRadius: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  visor: {
    position: 'absolute',
    left: '18%',
    top: '18%',
    borderRadius: 12,
    backgroundColor: '#67C4D8',
    borderWidth: 2,
    borderColor: '#A9F0FF',
  },
  visorShine: {
    width: '32%',
    height: '42%',
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.75)',
    marginLeft: 5,
    marginTop: 3,
  },
  backpack: {
    position: 'absolute',
    left: -8,
    top: '38%',
    height: '36%',
    borderRadius: 7,
  },
  hat: {
    position: 'absolute',
    width: '60%',
    height: '18%',
    borderRadius: 12,
    top: -8,
    left: '20%',
  },
  leg: {
    position: 'absolute',
    bottom: -8,
    width: '28%',
    height: '18%',
    borderRadius: 8,
    backgroundColor: '#24284A',
  },
  legLeft: { left: '16%' },
  legRight: { right: '16%' },
  fishBody: {
    position: 'absolute',
    width: 105,
    height: 58,
    bottom: 36,
    borderRadius: 32,
    backgroundColor: '#45C9D9',
  },
  fishEye: {
    position: 'absolute',
    width: 16,
    height: 16,
    right: 18,
    top: 12,
    borderRadius: 8,
    backgroundColor: '#F5F5FA',
  },
  fishTail: {
    position: 'absolute',
    width: 42,
    height: 50,
    left: -28,
    top: 4,
    borderTopLeftRadius: 30,
    borderBottomLeftRadius: 30,
    backgroundColor: '#6976F7',
  },
  fishFin: {
    position: 'absolute',
    width: 36,
    height: 30,
    left: 38,
    top: -18,
    borderRadius: 18,
    backgroundColor: '#F17BAA',
  },
  bubbleOne: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    right: 25,
    top: 15,
    borderWidth: 2,
    borderColor: '#45C9D9',
  },
  bubbleTwo: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    right: 48,
    top: 5,
    borderWidth: 2,
    borderColor: '#45C9D9',
  },
  wordBubble: {
    position: 'absolute',
    right: 5,
    top: 10,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#25293B',
    borderWidth: 2,
    borderColor: '#F6AE62',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordMark: {
    color: '#F6AE62',
    fontFamily: 'Inter-ExtraBold',
    fontSize: 24,
  },
});
