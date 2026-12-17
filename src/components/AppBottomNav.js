import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import colors from '../theme/colors';
import { playSfx } from '../utils/soundEffects';

const ITEMS = [
  { key: 'Home', label: 'Home', icon: '⌂' },
  { key: 'GameCatalog', label: 'Games', icon: '◇' },
  { key: 'OnlineMatchmaking', label: 'Multiplayer', icon: '◎' },
  { key: 'RecentGames', label: 'Library', icon: '▤' },
];

export default function AppBottomNav({ navigation, active = 'Home' }) {
  const { width } = useWindowDimensions();
  if (Platform.OS !== 'web' && width > 760) return null;

  return (
    <View style={styles.wrap}>
      {ITEMS.map((item) => {
        const selected = active === item.key;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            onPress={() => {
              playSfx('click');
              navigation.navigate(item.key);
            }}
            style={({ pressed }) => [
              styles.item,
              selected && styles.selected,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.icon, selected && styles.iconSelected]}>{item.icon}</Text>
            <Text style={[styles.label, selected && styles.labelSelected]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 8,
    minHeight: 64,
    borderRadius: 20,
    backgroundColor: '#25293B',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.11)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    shadowColor: '#050711',
    shadowOpacity: 0.5,
    shadowRadius: 18,
    elevation: 12,
  },
  item: {
    minWidth: 64,
    minHeight: 50,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {
    backgroundColor: 'rgba(155,114,242,0.16)',
  },
  pressed: {
    opacity: 0.82,
  },
  icon: {
    color: '#A6A9BA',
    fontSize: 20,
    lineHeight: 22,
  },
  iconSelected: {
    color: '#9B72F2',
  },
  label: {
    color: '#A6A9BA',
    fontFamily: 'Inter-Bold',
    fontSize: 9,
    marginTop: 2,
  },
  labelSelected: {
    color: '#F5F5FA',
  },
});
