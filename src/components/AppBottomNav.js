
import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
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
            <View style={[
              styles.iconContainer,
              selected && styles.iconContainerSelected,
            ]}>
              <Text style={[
                styles.icon,
                selected && styles.iconSelected,
              ]}>
                {item.icon}
              </Text>
            </View>

            <Text style={[
              styles.label,
              selected && styles.labelSelected,
            ]}>
              {item.label}
            </Text>

            {selected && <View style={styles.activeDot} />}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: Platform.OS === 'web' ? 12 : 10,

    minHeight: 72,
    borderRadius: 24,

    backgroundColor: '#20243A',
    borderWidth: 1,
    borderColor: 'rgba(105, 118, 247, 0.18)',

    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',

    paddingHorizontal: 7,
    paddingVertical: 7,

    shadowColor: '#080A18',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.38,
    shadowRadius: 18,
    elevation: 14,
  },

  item: {
    flex: 1,
    height: 58,
    borderRadius: 18,

    alignItems: 'center',
    justifyContent: 'center',

    position: 'relative',
  },

  selected: {
    backgroundColor: 'rgba(105, 118, 247, 0.16)',
  },

  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.96 }],
  },

  iconContainer: {
    width: 32,
    height: 30,
    borderRadius: 11,

    alignItems: 'center',
    justifyContent: 'center',
  },

  iconContainerSelected: {
    backgroundColor: 'rgba(105, 118, 247, 0.20)',
  },

  icon: {
    color: '#9298B3',
    fontSize: 23,
    lineHeight: 27,
    fontWeight: '600',
  },

  iconSelected: {
    color: '#9DA8FF',
  },

  label: {
    color: '#9298B3',
    fontFamily: 'Inter-Bold',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 3,
    letterSpacing: 0.2,
  },

  labelSelected: {
    color: '#E7DEFF',
    fontWeight: '800',
  },

  activeDot: {
    position: 'absolute',
    bottom: 1,

    width: 4,
    height: 4,
    borderRadius: 4,

    backgroundColor: '#A78BFA',
  },
});
