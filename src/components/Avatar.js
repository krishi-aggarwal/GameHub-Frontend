
import React from 'react';

import {
  View,
  Text,
  Image,
  StyleSheet,
} from 'react-native';

import colors from '../theme/colors';

export default function Avatar({
  uri,
  name = '?',
  size = 48,
}) {
  const initial =
    name?.trim()?.charAt(0)?.toUpperCase() || '?';

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={[
          styles.avatar,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
          },
        ]}
      />
    );
  }

  return (
    <View
      style={[
        styles.avatar,
        styles.fallback,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
      ]}
    >
      <Text
        style={[
          styles.initial,
          {
            fontSize: size * 0.38,
          },
        ]}
      >
        {initial}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    borderWidth: 2,
    borderColor: '#8B78E8',
    backgroundColor: '#24213F',
  },

  fallback: {
    backgroundColor: '#302957',

    justifyContent: 'center',
    alignItems: 'center',

    shadowColor: '#8B78E8',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.22,
    shadowRadius: 7,
    elevation: 4,
  },

  initial: {
    color: '#E9E1FF',
    fontFamily: 'Inter-Bold',
    fontWeight: '800',
    textAlign: 'center',
  },
});
