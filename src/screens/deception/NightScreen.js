import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import Screen from '../../components/Screen';
import GlassCard from '../../components/GlassCard';
import Avatar from '../../components/Avatar';
import GameHud from '../../components/GameHud';

import colors from '../../theme/colors';
import spacing from '../../theme/spacing';
import { submitNightAction, sendPredatorChat } from '../../api/deceptionApi';
import { getApiErrorMessage } from '../../api/apiUtils';
import { useAuth } from '../../context/AuthContext';
import { useGame } from '../../context/GameContext';
import { useToast } from '../../context/ToastContext';
import { playSfx } from '../../utils/soundEffects';
import LeaveGameModal from '../../components/LeaveGameModal';
import { leaveRoom } from '../../api/roomApi';

export default function NightScreen({ navigation }) {
  const { user, activeRoomCode, setActiveRoomCode } = useAuth();
  const { showToast } = useToast();

  const {
    sessionId,
    gamePhase,
    roundNumber,
    yourRole,
    yourUsername,
    players,
    lastEvent,
    fetchGameState,
    phaseEndsAt,
  } = useGame();

  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [predatorChatDraft, setPredatorChatDraft] = useState('');
  const [predatorMessages, setPredatorMessages] = useState([]);
  const [leaveVisible, setLeaveVisible] = useState(false);

  const currentUserId = user?.userId ?? user?.id ?? user?.userID ?? user?.user?.userId ?? null;
  const currentDisplayName = user?.displayName ?? user?.user?.displayName ?? yourUsername ?? 'Player';
  const normalizedRole = String(yourRole || '').toUpperCase();

  const isSamePlayer = (player) => {
    if (!player) return false;
    if (currentUserId != null && player.userId != null) {
      return String(player.userId) === String(currentUserId);
    }
    return String(player.displayName || '').toLowerCase() === String(currentDisplayName).toLowerCase();
  };

  const currentPlayer = useMemo(() => {
    return (players || []).find((p) => isSamePlayer(p));
  }, [players, currentUserId, currentDisplayName]);

  const isAlive = currentPlayer ? currentPlayer.alive !== false : true;

  // Sound cue on night start
  useEffect(() => {
    playSfx('start');
  }, []);

  useEffect(() => {
    if (gamePhase !== 'PREDATOR_DISCUSSION' || !phaseEndsAt) {
      setSecondsLeft(30);
      return undefined;
    }
    const update = () => {
      const remaining = Math.max(0, Math.ceil(
        (new Date(phaseEndsAt).getTime() - Date.now()) / 1000
      ));
      setSecondsLeft(remaining);
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [gamePhase, phaseEndsAt]);

  // Eligible targets
  const targetPlayers = useMemo(() => {
    return (players || []).filter((p) => {
      if (p.alive === false || p.left) return false;
      // Impostor cannot target fellow alive impostors or self
      if (normalizedRole === 'PREDATOR' && isSamePlayer(p)) return false;
      return true;
    });
  }, [players, normalizedRole, currentUserId]);

  // Phase transition
  useEffect(() => {
    if (gamePhase === 'DAY') {
      navigation.replace('Day');
    } else if (gamePhase === 'VOTING') {
      navigation.replace('Voting');
    } else if (gamePhase === 'GAME_OVER') {
      navigation.replace('GameOver');
    }
  }, [gamePhase, navigation]);

  useEffect(() => {
    if (!lastEvent) return;
    if (lastEvent.type === 'PREDATOR_CHAT_MESSAGE' && lastEvent.data?.message) {
      setPredatorMessages((current) => [
        ...current,
        `${lastEvent.data.displayName || lastEvent.data.username || 'Predator'}: ${lastEvent.data.message}`,
      ]);
      return;
    }
    if (lastEvent.type === 'PHASE_CHANGED') {
      const nextPhase = lastEvent.data?.phase || lastEvent.data;
      if (nextPhase === 'DAY') navigation.replace('Day');
      else if (nextPhase === 'VOTING') navigation.replace('Voting');
      else if (nextPhase === 'GAME_OVER') navigation.replace('GameOver');
    }
  }, [lastEvent, navigation]);

  const handleSelect = (playerId) => {
    if (submitted || !isAlive) return;
    playSfx('click');
    setSelectedPlayer(playerId);
  };

  const handleActionSubmit = async () => {
    if (!sessionId || !selectedPlayer || submitted || submitting) return;

    try {
      setSubmitting(true);
      if (normalizedRole === 'PREDATOR') {
        playSfx('kill');
        await submitNightAction(sessionId, 'ELIMINATE', selectedPlayer);
      } else {
        playSfx('click');
        await submitNightAction(
          sessionId,
          normalizedRole === 'DOCTOR' ? 'PROTECT' : 'INVESTIGATE',
          selectedPlayer
        );
      }

      setSubmitted(true);
      showToast('Action confirmed. Awaiting night resolution.', 'success');
      await fetchGameState(sessionId);
    } catch (err) {
      playSfx('error');
      showToast(getApiErrorMessage(err, 'Could not complete stealth action.'));
    } finally {
      setSubmitting(false);
    }
  };

  const isActionRole = normalizedRole === 'PREDATOR' || normalizedRole === 'DOCTOR' || normalizedRole === 'DETECTIVE';

  return (
    <Screen style={styles.screen}>
      <LeaveGameModal
        visible={leaveVisible}
        onCancel={() => setLeaveVisible(false)}
        onConfirm={async () => {
          try {
            if (activeRoomCode) await leaveRoom(activeRoomCode);
            await setActiveRoomCode(null);
            setLeaveVisible(false);
            navigation.replace('Home');
          } catch (error) {
            showToast(getApiErrorMessage(error, 'Could not leave the match.'));
          }
        }}
      />
      <View style={styles.mobileContainer}>
        <GameHud
          phase="NIGHT"
          roundNumber={roundNumber}
          players={players}
          username={yourUsername}
          displayName={currentDisplayName}
          avatarUrl={user?.avatarUrl}
          role={yourRole}
          observer={!isAlive}
          onLeave={() => setLeaveVisible(true)}
        />

        {gamePhase === 'PREDATOR_DISCUSSION' && normalizedRole === 'PREDATOR' && (
          <GlassCard style={styles.predatorDiscussionCard}>
            <Text style={styles.predatorDiscussionTitle}>Private predator discussion</Text>
            <Text style={styles.predatorCountdown}>{secondsLeft}s</Text>
            {predatorMessages.map((message, index) => (
              <Text key={`${message}-${index}`} style={styles.predatorMessage}>{message}</Text>
            ))}
            {secondsLeft > 0 && (
              <>
                <TextInput
                  value={predatorChatDraft}
                  onChangeText={setPredatorChatDraft}
                  maxLength={300}
                  placeholder="Message other predators"
                  placeholderTextColor={colors.textMuted}
                  style={styles.predatorInput}
                />
                <Pressable
                  disabled={!predatorChatDraft.trim()}
                  onPress={async () => {
                    try {
                      await sendPredatorChat(sessionId, predatorChatDraft.trim());
                      setPredatorMessages((current) => [
                        ...current,
                        predatorChatDraft.trim(),
                      ]);
                      setPredatorChatDraft('');
                    } catch (error) {
                      showToast(getApiErrorMessage(error, 'Could not send predator message.'));
                    }
                  }}
                  style={styles.predatorSend}
                >
                  <Text style={styles.predatorSendText}>SEND PRIVATELY</Text>
                </Pressable>
              </>
            )}
          </GlassCard>
        )}

        {/* AMONG US SABOTAGE BANNER */}
        <View style={[styles.nightBanner, normalizedRole === 'PREDATOR' && styles.nightBannerImpostor]}>
          <Text style={styles.nightIcon}>{normalizedRole === 'PREDATOR' ? '🔪' : normalizedRole === 'DOCTOR' ? '🩺' : normalizedRole === 'DETECTIVE' ? '🔍' : '🌙'}</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.nightKicker, normalizedRole === 'PREDATOR' && styles.kickerRed]}>
              {normalizedRole === 'PREDATOR' ? 'SABOTAGE PROTOCOL' : 'SHIP LIGHTS OUT'}
            </Text>
            <Text style={styles.nightTitle}>
              {normalizedRole === 'PREDATOR'
                ? 'Eliminate a Target'
                : normalizedRole === 'DOCTOR'
                ? 'Shield a Crewmate'
                : normalizedRole === 'DETECTIVE'
                ? 'Investigate a Suspect'
                : 'Sleep Tight, Crewmate'}
            </Text>
            <Text style={styles.nightSubtitle}>
              {normalizedRole === 'PREDATOR'
                ? 'Choose a crewmate to secretly eliminate in the dark.'
                : normalizedRole === 'DOCTOR'
                ? 'Select one player to shield from tonight\'s attack.'
                : normalizedRole === 'DETECTIVE'
                ? 'Scan one crewmate to learn their secret identity.'
                : 'Stay hidden while the ship life support runs.'}
            </Text>
          </View>
        </View>

        {/* TARGET SELECTION LIST */}
        {isActionRole && isAlive ? (
          <ScrollView contentContainerStyle={styles.targetsList} showsVerticalScrollIndicator={false}>
            {targetPlayers.map((target) => {
              const isSelected = String(selectedPlayer) === String(target.userId);
              const isSelf = isSamePlayer(target);

              return (
                <Pressable
                  key={target.userId}
                  disabled={submitted}
                  onPress={() => handleSelect(target.userId)}
                  style={({ pressed }) => [
                    styles.targetCard,
                    isSelected && (normalizedRole === 'PREDATOR' ? styles.targetSelectedKill : styles.targetSelected),
                    pressed && styles.cardPressed,
                  ]}
                >
                  <Avatar uri={target.avatarUrl} name={target.displayName || target.username} size={36} />

                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={styles.targetName}>
                      {target.displayName || target.username}{isSelf ? ' (You)' : ''}
                    </Text>
                    <Text style={styles.targetDesc}>
                      {normalizedRole === 'PREDATOR' ? 'Vulnerable crewmate' : 'Ship occupant'}
                    </Text>
                  </View>

                  <View style={[styles.radioCircle, isSelected && styles.radioActive]}>
                    {isSelected && <View style={styles.radioDot} />}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : (
          <View style={styles.innocentSleepBox}>
            <Text style={styles.innocentEmoji}>💤</Text>
            <Text style={styles.innocentTitle}>Waiting for Dawn...</Text>
            <Text style={styles.innocentText}>
              You have no night abilities. Watch ship status and wait for emergency discussion at daybreak.
            </Text>
          </View>
        )}

        {/* CONFIRM BUTTON */}
        {isActionRole && isAlive && !submitted && (
          <Pressable
            onPress={handleActionSubmit}
            disabled={!selectedPlayer || submitting}
            style={({ pressed }) => [
              styles.actionBtn,
              normalizedRole === 'PREDATOR' ? styles.actionBtnKill : styles.actionBtnNormal,
              !selectedPlayer && styles.btnDisabled,
              pressed && styles.btnPressed,
            ]}
          >
            <Text style={styles.actionBtnText}>
              {submitting
                ? 'EXECUTING...'
                : normalizedRole === 'PREDATOR'
                ? 'EXECUTE ELIMINATION 🔪'
                : normalizedRole === 'DOCTOR'
                ? 'ACTIVATE MEDICAL SHIELD 🛡️'
                : 'COMMENCE SECURITY SCAN 🔍'}
            </Text>
          </Pressable>
        )}

        {submitted && (
          <View style={styles.lockedBox}>
            <Text style={styles.lockedText}>✓ STEALTH ACTION RECORDED FOR TONIGHT</Text>
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  mobileContainer: {
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 14,
    justifyContent: 'space-between',
    maxWidth: 580,
    width: '100%',
    alignSelf: 'center',
  },
  nightBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(30, 27, 75, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.3)',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  nightBannerImpostor: {
    backgroundColor: 'rgba(69, 10, 10, 0.75)',
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },
  nightIcon: {
    fontSize: 26,
  },
  nightKicker: {
    color: colors.neonCyan,
    fontFamily: 'Inter-Bold',
    fontSize: 9,
    letterSpacing: 1,
  },
  kickerRed: {
    color: colors.amongRedBright,
  },
  nightTitle: {
    color: colors.text,
    fontFamily: 'Inter-ExtraBold',
    fontSize: 16,
    marginTop: 1,
  },
  nightSubtitle: {
    color: colors.textSecondary,
    fontFamily: 'Inter',
    fontSize: 10.5,
    lineHeight: 14,
    marginTop: 2,
  },
  targetsList: {
    gap: 8,
    paddingBottom: 6,
  },
  targetCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(17, 24, 39, 0.75)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 10,
    gap: 10,
  },
  targetSelected: {
    borderColor: colors.neonCyan,
    backgroundColor: 'rgba(0, 240, 255, 0.12)',
  },
  targetSelectedKill: {
    borderColor: colors.amongRedBright,
    backgroundColor: 'rgba(239, 68, 68, 0.18)',
  },
  targetName: {
    color: colors.text,
    fontFamily: 'Inter-Bold',
    fontSize: 13,
  },
  targetDesc: {
    color: colors.textMuted,
    fontFamily: 'Inter',
    fontSize: 9.5,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: colors.neonCyan,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.neonCyan,
  },
  innocentSleepBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 10,
  },
  innocentEmoji: {
    fontSize: 48,
    marginBottom: 8,
  },
  innocentTitle: {
    color: colors.text,
    fontFamily: 'Inter-ExtraBold',
    fontSize: 16,
    marginBottom: 4,
  },
  innocentText: {
    color: colors.textMuted,
    fontFamily: 'Inter',
    fontSize: 11.5,
    textAlign: 'center',
    lineHeight: 16,
  },
  actionBtn: {
    minHeight: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  actionBtnKill: {
    backgroundColor: colors.amongRedBright,
    shadowColor: colors.amongRedBright,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  actionBtnNormal: {
    backgroundColor: colors.primary,
  },
  actionBtnText: {
    color: colors.white,
    fontFamily: 'Inter-ExtraBold',
    fontSize: 12,
    letterSpacing: 0.8,
  },
  btnDisabled: {
    opacity: 0.4,
  },
  btnPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  predatorDiscussionCard: {
    gap: 8,
    marginBottom: 10,
  },
  predatorDiscussionTitle: {
    color: colors.amongRedBright,
    fontFamily: 'Inter-ExtraBold',
    textAlign: 'center',
  },
  predatorCountdown: {
    color: colors.text,
    fontFamily: 'Inter-ExtraBold',
    fontSize: 28,
    textAlign: 'center',
  },
  predatorMessage: {
    color: colors.textSecondary,
    fontFamily: 'Inter',
  },
  predatorInput: {
    minHeight: 42,
    color: colors.text,
    backgroundColor: 'rgba(15,23,42,0.8)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 12,
  },
  predatorSend: {
    backgroundColor: colors.amongRedBright,
    borderRadius: 10,
    alignItems: 'center',
    paddingVertical: 10,
  },
  predatorSendText: {
    color: colors.white,
    fontFamily: 'Inter-ExtraBold',
  },
  cardPressed: {
    opacity: 0.85,
  },
  lockedBox: {
    backgroundColor: 'rgba(16, 231, 117, 0.12)',
    borderWidth: 1,
    borderColor: colors.neonLime,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  lockedText: {
    color: colors.neonLime,
    fontFamily: 'Inter-Bold',
    fontSize: 11,
    letterSpacing: 0.5,
  },
});
