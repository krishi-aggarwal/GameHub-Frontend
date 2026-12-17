import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import colors from '../theme/colors';
import GlassCard from './GlassCard';
import GlassButton from './GlassButton';

export default function GameActionModal({
  visible,
  game,
  supportsOffline,
  onClose,
  onOffline,
  onOnline,
  onCreateRoom,
}) {
  if (!game) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.panel} onPress={() => {}}>
          <GlassCard style={styles.card}>
            <View style={styles.handle} />
            <Text style={styles.kicker}>CHOOSE GAME MODE</Text>
            <Text style={styles.title}>{game.name}</Text>
            <Text style={styles.subtitle}>
              {game.description || 'Choose how you want to play.'}
            </Text>

            {supportsOffline && (
              <GlassButton
                title="PLAY OFFLINE"
                variant="primary"
                onPress={onOffline}
                style={styles.action}
              />
            )}
            <GlassButton
              title="FIND ONLINE PLAYERS"
              variant="cyan"
              onPress={onOnline}
              style={styles.action}
            />
            <GlassButton
              title="CREATE PRIVATE ROOM"
              variant="secondary"
              onPress={onCreateRoom}
              style={styles.action}
            />
            <GlassButton
              title="CANCEL"
              variant="secondary"
              onPress={onClose}
              style={styles.cancel}
            />
          </GlassCard>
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
    maxWidth: 470,
  },
  card: {
    alignItems: 'stretch',
    padding: 20,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  kicker: {
    color: colors.neonCyan,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
    textAlign: 'center',
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 6,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 16,
  },
  action: {
    marginTop: 8,
    minHeight: 52,
  },
  cancel: {
    marginTop: 14,
  },
});
