import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Avatar from './Avatar';
import { playSfx } from '../utils/soundEffects';

export default function ReferenceHeader({
  title,
  subtitle,
  user,
  onBack,
  onProfile,
  right,
  compact = false,
}) {
  return (
    <View style={[styles.wrap, compact && styles.compact]}>
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => {
            playSfx('click');
            onBack();
          }}
          style={styles.back}
          hitSlop={8}
        >
          <Text style={styles.backArrow}>‹</Text>
        </Pressable>
      ) : (
        <View style={styles.brandMark}>
          <Text style={styles.brandMarkText}>G</Text>
        </View>
      )}

      <View style={styles.textBlock}>
        {!!subtitle && <Text numberOfLines={1} style={styles.subtitle}>{subtitle}</Text>}
        {!!title && <Text numberOfLines={1} style={styles.title}>{title}</Text>}
      </View>

      <View style={styles.right}>
        {right}
        {onProfile && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open profile"
            onPress={onProfile}
            hitSlop={6}
          >
            <Avatar
              uri={user?.avatarUrl}
              name={user?.displayName || user?.username || 'Player'}
              size={40}
            />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    marginBottom: 12,
  },
  compact: {
    minHeight: 48,
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: '#25293B',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: {
    color: '#F5F5FA',
    fontSize: 34,
    lineHeight: 38,
    marginTop: -3,
  },
  brandMark: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: '#6976F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMarkText: {
    color: '#FFFFFF',
    fontFamily: 'Inter-ExtraBold',
    fontSize: 20,
  },
  textBlock: {
    flex: 1,
    marginLeft: 12,
  },
  subtitle: {
    color: '#A6A9BA',
    fontFamily: 'Inter-Bold',
    fontSize: 10,
    letterSpacing: 0.6,
  },
  title: {
    color: '#F5F5FA',
    fontFamily: 'Inter-ExtraBold',
    fontSize: 20,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
