import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import colors from '../theme/colors';
import GlassButton from './GlassButton';

export default function LeaveGameModal({
  visible,
  title = 'Leave this game?',
  message = 'Leaving will remove you from the active match. Host control may transfer to another player.',
  onCancel,
  onConfirm,
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable style={styles.panel} onPress={() => {}}>
          <View style={styles.card}>
            <View style={styles.iconWrap}>
              <Text style={styles.icon}>←</Text>
            </View>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.message}>{message}</Text>
            <View style={styles.actions}>
              <GlassButton
                title="STAY"
                variant="secondary"
                onPress={onCancel}
                style={styles.action}
              />
              <GlassButton
                title="LEAVE GAME"
                variant="danger"
                onPress={onConfirm}
                style={styles.action}
              />
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(4, 8, 24, 0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  panel: {
    width: '100%',
    maxWidth: 430,
  },
  card: {
    backgroundColor: '#25293B',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 22,
    padding: 22,
    alignItems: 'center',
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(241,123,170,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    color: colors.neonPink,
    fontSize: 24,
    fontWeight: '900',
  },
  title: {
    color: colors.text,
    fontFamily: 'Inter-ExtraBold',
    fontSize: 22,
    marginTop: 12,
  },
  message: {
    color: colors.textSecondary,
    fontFamily: 'Inter',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 18,
  },
  action: {
    flex: 1,
  },
});
