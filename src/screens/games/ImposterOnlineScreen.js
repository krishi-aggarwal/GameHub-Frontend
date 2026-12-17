import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import Screen from '../../components/Screen';
import GlassCard from '../../components/GlassCard';
import GlassButton from '../../components/GlassButton';
import Avatar from '../../components/Avatar';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../api/apiUtils';
import { connectToRoom, disconnectFromRoom } from '../../api/gameSocket';
import {
  beginImposterClues,
  getImposterState,
  replayImposter,
  sendImposterChat,
  startImposterVoting,
  submitImposterClue,
  submitImposterVote,
} from '../../api/imposterApi';
import colors from '../../theme/colors';
import spacing from '../../theme/spacing';
import LeaveGameModal from '../../components/LeaveGameModal';
import { leaveRoom } from '../../api/roomApi';

export default function ImposterOnlineScreen({ navigation, route }) {
  const roomCode = route?.params?.roomCode;
  const { token, user, setActiveRoomCode } = useAuth();
  const { showToast } = useToast();
  const [game, setGame] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [clue, setClue] = useState('');
  const [chat, setChat] = useState('');
  const [selectedVote, setSelectedVote] = useState(null);
  const [leaveVisible, setLeaveVisible] = useState(false);

  const refresh = useCallback(async () => {
    if (!roomCode) return;
    try {
      setGame(await getImposterState(roomCode));
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not load the imposter match.'));
    } finally {
      setLoading(false);
    }
  }, [roomCode, showToast]);

  useEffect(() => {
    refresh();
    if (!roomCode || !token) return undefined;
    connectToRoom(roomCode, (event) => {
      if (event?.type?.startsWith('IMPOSTER')) refresh();
    }, token);
    const interval = setInterval(refresh, 3000);
    return () => {
      clearInterval(interval);
      disconnectFromRoom();
    };
  }, [refresh, roomCode, token]);

  async function run(action, message) {
    try {
      setBusy(true);
      setGame(await action());
      if (message) showToast(message, 'success');
    } catch (error) {
      showToast(getApiErrorMessage(error, 'The action could not be completed.'));
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <Screen><View style={styles.centered}><ActivityIndicator color={colors.primary} /></View></Screen>;
  }
  if (!game) {
    return <Screen><View style={styles.centered}><Text style={styles.title}>Game unavailable</Text></View></Screen>;
  }

  const currentUserId = user?.userId ?? user?.id;
  const isMyClueTurn = game.phase === 'CLUE'
    && String(game.currentClueUserId) === String(currentUserId);

  return (
    <Screen>
      <LeaveGameModal
        visible={leaveVisible}
        onCancel={() => setLeaveVisible(false)}
        onConfirm={async () => {
          try {
            await leaveRoom(roomCode);
            await setActiveRoomCode(null);
            disconnectFromRoom();
            navigation.replace('Home');
          } catch (error) {
            showToast(getApiErrorMessage(error, 'Could not leave the match.'));
          }
        }}
      />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.kicker}>GUESS THE IMPOSTER · ROOM {roomCode}</Text>
            <Text style={styles.title}>{game.category}</Text>
          </View>
          <Text style={styles.phase}>{game.phase.replace('_', ' ')}</Text>
          <Pressable onPress={() => setLeaveVisible(true)} style={styles.leaveButton}>
            <Text style={styles.leaveButtonText}>LEAVE</Text>
          </Pressable>
        </View>

        {game.phase === 'ROLE_REVEAL' && (
          <GlassCard style={styles.card}>
            <Text style={styles.roleLabel}>{game.imposter ? 'YOU ARE THE IMPOSTER' : 'YOUR SECRET WORD'}</Text>
            <Text style={[styles.secret, game.imposter && styles.danger]}>
              {game.imposter ? 'BLUFF WITHOUT THE WORD' : game.secretWord}
            </Text>
            {game.isHost && (
              <GlassButton title="BEGIN CLUE ROUND" disabled={busy} onPress={() => run(() => beginImposterClues(roomCode))} />
            )}
            {!game.isHost && <Text style={styles.helper}>The host will begin clue rounds.</Text>}
          </GlassCard>
        )}

        {game.phase === 'CLUE' && (
          <GlassCard style={styles.card}>
            <Text style={styles.sectionTitle}>
              {isMyClueTurn ? 'Your clue' : 'Listening to clues'}
            </Text>
            {!game.imposter && <Text style={styles.helper}>Secret word: {game.secretWord}</Text>}
            {isMyClueTurn && (
              <View>
                <TextInput
                  value={clue}
                  onChangeText={setClue}
                  maxLength={40}
                  placeholder="Give a short clue"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />
                <GlassButton
                  title="SUBMIT CLUE"
                  disabled={busy || !clue.trim()}
                  onPress={() => {
                    run(() => submitImposterClue(roomCode, clue), 'Clue submitted.')
                      .then(() => setClue(''));
                  }}
                />
              </View>
            )}
            {game.clues.map((item) => (
              <View key={`${item.userId}-${item.text}`} style={styles.clueRow}>
                <Text style={styles.playerName}>{item.displayName}</Text>
                <Text style={styles.clueText}>{item.text}</Text>
              </View>
            ))}
          </GlassCard>
        )}

        {game.phase === 'DISCUSSION' && (
          <GlassCard style={styles.card}>
            <Text style={styles.sectionTitle}>Discussion</Text>
            <ScrollView style={styles.chatList}>
              {game.chatMessages.map((message, index) => (
                <View key={`${message.userId}-${index}`} style={styles.chatRow}>
                  <Text style={styles.chatName}>{message.displayName}</Text>
                  <Text style={styles.chatText}>{message.text}</Text>
                </View>
              ))}
            </ScrollView>
            <TextInput
              value={chat}
              onChangeText={setChat}
              maxLength={280}
              placeholder="Discuss the clues"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <View style={styles.row}>
              <GlassButton
                title="SEND"
                size="small"
                disabled={busy || !chat.trim()}
                onPress={() => run(() => sendImposterChat(roomCode, chat)).then(() => setChat(''))}
              />
              {game.isHost && (
                <GlassButton
                  title="START VOTE"
                  size="small"
                  variant="secondary"
                  disabled={busy}
                  onPress={() => run(() => startImposterVoting(roomCode))}
                />
              )}
            </View>
          </GlassCard>
        )}

        {game.phase === 'VOTING' && (
          <GlassCard style={styles.card}>
            <Text style={styles.sectionTitle}>Choose the imposter</Text>
            {game.players.filter((player) => !player.left
              && String(player.userId) !== String(currentUserId)).map((player) => (
              <Pressable
                key={player.userId}
                onPress={() => setSelectedVote(player.userId)}
                style={[styles.vote, String(selectedVote) === String(player.userId) && styles.voteActive]}
              >
                <Avatar name={player.displayName} size={32} />
                <Text style={styles.voteName}>{player.displayName}</Text>
              </Pressable>
            ))}
            <GlassButton
              title="CAST VOTE"
              disabled={busy || !selectedVote}
              onPress={() => {
                run(() => submitImposterVote(roomCode, selectedVote), 'Vote submitted.')
                  .then(() => setSelectedVote(null));
              }}
            />
          </GlassCard>
        )}

        {game.phase === 'RESULT' && (
          <GlassCard style={styles.card}>
            <Text style={[styles.result, game.impostersWin ? styles.danger : styles.success]}>
              {game.impostersWin ? 'IMPOSTERS WIN' : 'CREWMATES WIN'}
            </Text>
            {game.eliminatedName && (
              <Text style={styles.helper}>{game.eliminatedName} was eliminated.</Text>
            )}
            {game.isHost && (
              <GlassButton title="PLAY AGAIN" disabled={busy} onPress={() => run(() => replayImposter(roomCode))} />
            )}
            <GlassButton
              title="LEAVE MATCH"
              variant="secondary"
              onPress={() => navigation.replace('Home')}
            />
          </GlassCard>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: 14, paddingBottom: 40 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kicker: { color: colors.primaryLight, fontWeight: '800', letterSpacing: 1 },
  title: { color: colors.textPrimary, fontSize: 28, fontWeight: '900' },
  phase: { color: colors.textSecondary, fontWeight: '800', fontSize: 12 },
  leaveButton: {
    minWidth: 64,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.35)',
    backgroundColor: 'rgba(239,68,68,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leaveButtonText: { color: colors.danger, fontWeight: '900', fontSize: 11 },
  card: { padding: spacing.lg, gap: 12 },
  roleLabel: { color: colors.textSecondary, textAlign: 'center', fontWeight: '800' },
  secret: { color: colors.textPrimary, textAlign: 'center', fontSize: 26, fontWeight: '900' },
  danger: { color: colors.danger },
  success: { color: colors.success },
  helper: { color: colors.textSecondary, textAlign: 'center' },
  sectionTitle: { color: colors.textPrimary, fontSize: 20, fontWeight: '900' },
  input: { width: '100%', minHeight: 48, color: colors.textPrimary, backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, paddingVertical: 12 },
  clueRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.border, paddingVertical: 10 },
  playerName: { color: colors.textSecondary, fontWeight: '800' },
  clueText: { color: colors.textPrimary, fontWeight: '900' },
  chatList: { maxHeight: 180 },
  chatRow: { borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 8 },
  chatName: { color: colors.textSecondary, fontSize: 12, fontWeight: '800' },
  chatText: { color: colors.textPrimary },
  row: { flexDirection: 'row', gap: 10, justifyContent: 'center' },
  vote: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, padding: 12 },
  voteActive: { borderColor: colors.primary, backgroundColor: colors.primaryMuted },
  voteName: { color: colors.textPrimary, fontWeight: '800' },
  result: { fontSize: 28, fontWeight: '900', textAlign: 'center' },
});
