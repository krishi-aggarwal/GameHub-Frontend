import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import Avatar from '../../components/Avatar';
import GlassButton from '../../components/GlassButton';
import GlassCard from '../../components/GlassCard';
import Screen from '../../components/Screen';
import colors from '../../theme/colors';
import spacing from '../../theme/spacing';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import LeaveGameModal from '../../components/LeaveGameModal';
import ReferenceHeader from '../../components/ReferenceHeader';

const WORD_SETS = {
  TECHNOLOGY: ['Satellite', 'Keyboard', 'Router', 'Drone', 'Database'],
  FOOD: ['Pancake', 'Sushi', 'Taco', 'Popcorn', 'Lasagna'],
  TRAVEL: ['Passport', 'Lighthouse', 'Backpack', 'Cruise', 'Airport'],
  ANIMALS: ['Penguin', 'Octopus', 'Giraffe', 'Hamster', 'Dolphin'],
};

function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function GuessTheImposterScreen({ navigation }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [stage, setStage] = useState('SETUP');
  const [namesText, setNamesText] = useState('');
  const [category, setCategory] = useState('TECHNOLOGY');
  const [imposterCount, setImposterCount] = useState(1);
  const [players, setPlayers] = useState([]);
  const [revealIndex, setRevealIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [secretWord, setSecretWord] = useState('');
  const [clueIndex, setClueIndex] = useState(0);
  const [clueDraft, setClueDraft] = useState('');
  const [clues, setClues] = useState([]);
  const [voteIndex, setVoteIndex] = useState(0);
  const [selectedVote, setSelectedVote] = useState(null);
  const [votes, setVotes] = useState({});
  const [leaveVisible, setLeaveVisible] = useState(false);

  const alivePlayers = useMemo(
    () => players.filter((player) => !player.eliminated),
    [players]
  );

  function startGame() {
    const names = namesText
      .split(/\r?\n/)
      .map((name) => name.trim())
      .filter(Boolean);

    if (names.length < 3) {
      showToast('At least 3 players are required.');
      return;
    }
    if (names.length > 12) {
      showToast('Pass and play supports up to 12 players.');
      return;
    }
    if (new Set(names.map((name) => name.toLowerCase())).size !== names.length) {
      showToast('Every player needs a unique name.');
      return;
    }
    if (imposterCount >= names.length) {
      showToast('There must be at least one player who knows the word.');
      return;
    }

    const selectedWord = shuffled(WORD_SETS[category])[0];
    const shuffledNames = shuffled(names);
    const imposterNames = new Set(shuffledNames.slice(0, imposterCount));
    setSecretWord(selectedWord);
    setPlayers(shuffledNames.map((name) => ({
      id: name,
      name,
      imposter: imposterNames.has(name),
      eliminated: false,
    })));
    setRevealIndex(0);
    setRevealed(false);
    setClueIndex(0);
    setClues([]);
    setVoteIndex(0);
    setVotes({});
    setStage('HANDOVER');
  }

  function submitClue() {
    const clue = clueDraft.trim();
    if (!clue) {
      showToast('Write a clue before continuing.');
      return;
    }
    if (clue.toLowerCase().includes(secretWord.toLowerCase())) {
      showToast('Do not reveal the secret word in your clue.');
      return;
    }
    setClues((current) => [
      ...current,
      { playerId: players[clueIndex].id, playerName: players[clueIndex].name, clue },
    ]);
    setClueDraft('');
    if (clueIndex >= players.length - 1) {
      setStage('DISCUSSION');
    } else {
      setClueIndex((current) => current + 1);
      setStage('CLUE_HANDOVER');
    }
  }

  function submitVote() {
    if (!selectedVote) {
      showToast('Select one player to vote for.');
      return;
    }
    const voter = alivePlayers[voteIndex];
    setVotes((current) => ({ ...current, [voter.id]: selectedVote }));
    setSelectedVote(null);
    if (voteIndex >= alivePlayers.length - 1) {
      setStage('RESULT');
    } else {
      setVoteIndex((current) => current + 1);
      setStage('VOTE_HANDOVER');
    }
  }

  const voteCounts = useMemo(() => {
    const counts = {};
    Object.values(votes).forEach((target) => {
      counts[target] = (counts[target] || 0) + 1;
    });
    return counts;
  }, [votes]);

  const eliminatedName = useMemo(() => {
    const entries = Object.entries(voteCounts);
    if (!entries.length) return null;
    const max = Math.max(...entries.map(([, count]) => count));
    const leaders = entries.filter(([, count]) => count === max);
    return leaders.length === 1 ? leaders[0][0] : null;
  }, [voteCounts]);

  const eliminatedPlayer = players.find((player) => player.id === eliminatedName);
  const impostersWin = eliminatedPlayer ? !eliminatedPlayer.imposter : true;

  if (stage === 'SETUP') {
    return (
      <Screen>
        <LeaveGameModal visible={leaveVisible} onCancel={() => setLeaveVisible(false)} onConfirm={() => { setLeaveVisible(false); setStage('SETUP'); }} />
        <ScrollView contentContainerStyle={styles.container}>
          <ReferenceHeader
            title="Guess the Imposter"
            subtitle="WORDS EDITION · PASS & PLAY"
            onBack={() => navigation.goBack()}
            compact
          />
          <GlassCard style={styles.card}>
            <Text style={styles.label}>PLAYER NAMES — ONE PER LINE</Text>
            <TextInput
              value={namesText}
              onChangeText={setNamesText}
              multiline
              placeholder={'Alex\nMaya\nSam'}
              placeholderTextColor={colors.textMuted}
              style={[styles.input, styles.namesInput]}
            />
            <Text style={styles.label}>CATEGORY</Text>
            <View style={styles.chips}>
              {Object.keys(WORD_SETS).map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setCategory(item)}
                  style={[styles.chip, category === item && styles.chipActive]}
                >
                  <Text style={[styles.chipText, category === item && styles.chipTextActive]}>{item}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.label}>IMPOSTERS</Text>
            <View style={styles.chips}>
              {[1, 2].map((count) => (
                <Pressable
                  key={count}
                  onPress={() => setImposterCount(count)}
                  disabled={count === 2 && namesText.split(/\r?\n/).filter((name) => name.trim()).length < 5}
                  style={[styles.chip, imposterCount === count && styles.chipActive]}
                >
                  <Text style={[styles.chipText, imposterCount === count && styles.chipTextActive]}>
                    {count}
                  </Text>
                </Pressable>
              ))}
            </View>
            <GlassButton title="START PRIVATE SETUP" onPress={startGame} />
          </GlassCard>
        </ScrollView>
      </Screen>
    );
  }

  if (stage === 'HANDOVER' || stage === 'CLUE_HANDOVER' || stage === 'VOTE_HANDOVER') {
    const cluePlayer = stage === 'CLUE_HANDOVER' ? players[clueIndex] : null;
    const votePlayer = stage === 'VOTE_HANDOVER' ? alivePlayers[voteIndex] : null;
    const player = stage === 'HANDOVER' ? players[revealIndex] : cluePlayer || votePlayer;
    return (
      <Screen>
        <LeaveGameModal visible={leaveVisible} onCancel={() => setLeaveVisible(false)} onConfirm={() => { setLeaveVisible(false); setStage('SETUP'); }} />
        <Pressable onPress={() => setLeaveVisible(true)} style={styles.leaveCorner}><Text style={styles.leaveText}>LEAVE</Text></Pressable>
        <View style={styles.centered}>
          <GlassCard style={styles.handoverCard}>
            <Text style={styles.kicker}>PRIVATE HANDOVER</Text>
            <Avatar name={player?.name || 'Player'} size={72} />
            <Text style={styles.handoverTitle}>{player?.name}</Text>
            <Text style={styles.handoverText}>
              {stage === 'HANDOVER'
                ? 'Only this player should look at the screen.'
                : stage === 'CLUE_HANDOVER'
                  ? 'Prepare your one-word-or-short-phrase clue.'
                  : 'Prepare to make your vote privately.'}
            </Text>
            <GlassButton
              title="I AM READY"
              onPress={() => setStage(stage === 'HANDOVER'
                ? 'REVEAL'
                : stage === 'CLUE_HANDOVER'
                  ? 'CLUE'
                  : 'VOTE')}
            />
          </GlassCard>
        </View>
      </Screen>
    );
  }

  if (stage === 'REVEAL') {
    const player = players[revealIndex];
    return (
      <Screen>
        <LeaveGameModal visible={leaveVisible} onCancel={() => setLeaveVisible(false)} onConfirm={() => { setLeaveVisible(false); setStage('SETUP'); }} />
        <Pressable onPress={() => setLeaveVisible(true)} style={styles.leaveCorner}><Text style={styles.leaveText}>LEAVE</Text></Pressable>
        <View style={styles.centered}>
          <GlassCard style={styles.handoverCard}>
            <Text style={styles.kicker}>SECRET ROLE</Text>
            <Text style={styles.revealName}>{player.name}</Text>
            {revealed ? (
              <>
                <Text style={[styles.roleText, player.imposter && styles.imposterText]}>
                  {player.imposter ? 'IMPOSTER' : 'KNOW THE WORD'}
                </Text>
                <Text style={styles.secretWord}>
                  {player.imposter ? 'Do not know the word. Bluff carefully.' : secretWord}
                </Text>
                <GlassButton
                  title={revealIndex === players.length - 1 ? 'START CLUES' : 'HIDE & PASS'}
                  onPress={() => {
                    setRevealed(false);
                    if (revealIndex === players.length - 1) {
                      setStage('CLUE_HANDOVER');
                    } else {
                      setRevealIndex((current) => current + 1);
                      setStage('HANDOVER');
                    }
                  }}
                />
              </>
            ) : (
              <GlassButton title="REVEAL MY ROLE" onPress={() => setRevealed(true)} />
            )}
          </GlassCard>
        </View>
      </Screen>
    );
  }

  if (stage === 'CLUE') {
    const player = players[clueIndex];
    return (
      <Screen>
        <LeaveGameModal visible={leaveVisible} onCancel={() => setLeaveVisible(false)} onConfirm={() => { setLeaveVisible(false); setStage('SETUP'); }} />
        <Pressable onPress={() => setLeaveVisible(true)} style={styles.leaveCorner}><Text style={styles.leaveText}>LEAVE</Text></Pressable>
        <View style={styles.centered}>
          <GlassCard style={styles.handoverCard}>
            <Text style={styles.kicker}>CLUE {clueIndex + 1} OF {players.length}</Text>
            <Text style={styles.handoverTitle}>{player.name}</Text>
            {!player.imposter && (
              <Text style={styles.secretWord}>Secret word: {secretWord}</Text>
            )}
            {player.imposter && (
              <Text style={styles.handoverText}>You are the imposter. Give a convincing clue.</Text>
            )}
            <TextInput
              value={clueDraft}
              onChangeText={setClueDraft}
              placeholder="Your clue"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              maxLength={40}
            />
            <GlassButton title="SUBMIT CLUE" onPress={submitClue} />
          </GlassCard>
        </View>
      </Screen>
    );
  }

  if (stage === 'DISCUSSION') {
    return (
      <Screen>
        <LeaveGameModal visible={leaveVisible} onCancel={() => setLeaveVisible(false)} onConfirm={() => { setLeaveVisible(false); setStage('SETUP'); }} />
        <Pressable onPress={() => setLeaveVisible(true)} style={styles.leaveCorner}><Text style={styles.leaveText}>LEAVE</Text></Pressable>
        <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.kicker}>DISCUSSION</Text>
          <Text style={styles.title}>Review the clues</Text>
          {clues.map((item) => (
            <GlassCard key={`${item.playerId}-${item.clue}`} style={styles.clueCard}>
              <Text style={styles.clueName}>{item.playerName}</Text>
              <Text style={styles.clueText}>{item.clue}</Text>
            </GlassCard>
          ))}
          <GlassButton
            title="BEGIN PRIVATE VOTING"
            onPress={() => {
              setVoteIndex(0);
              setVotes({});
              setStage('VOTE_HANDOVER');
            }}
          />
        </ScrollView>
      </Screen>
    );
  }

  if (stage === 'VOTE') {
    const voter = alivePlayers[voteIndex];
    return (
      <Screen>
        <LeaveGameModal visible={leaveVisible} onCancel={() => setLeaveVisible(false)} onConfirm={() => { setLeaveVisible(false); setStage('SETUP'); }} />
        <Pressable onPress={() => setLeaveVisible(true)} style={styles.leaveCorner}><Text style={styles.leaveText}>LEAVE</Text></Pressable>
        <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.kicker}>PRIVATE VOTE · {voteIndex + 1}/{alivePlayers.length}</Text>
          <Text style={styles.title}>{voter.name}, choose an imposter</Text>
          {alivePlayers.filter((player) => player.id !== voter.id).map((player) => (
            <Pressable
              key={player.id}
              onPress={() => setSelectedVote(player.id)}
              style={[styles.voteCard, selectedVote === player.id && styles.voteCardActive]}
            >
              <Text style={[styles.voteName, selectedVote === player.id && styles.voteNameActive]}>
                {player.name}
              </Text>
            </Pressable>
          ))}
          <GlassButton title="CAST VOTE" onPress={submitVote} />
        </ScrollView>
      </Screen>
    );
  }

  const victoryText = impostersWin ? 'IMPOSTERS WIN' : 'CREWMATES WIN';
  return (
    <Screen>
      <View style={styles.centered}>
        <GlassCard style={styles.handoverCard}>
          <Text style={styles.kicker}>ROUND RESULTS</Text>
          <Text style={[styles.resultTitle, impostersWin ? styles.imposterText : styles.crewmateText]}>
            {victoryText}
          </Text>
          <Text style={styles.secretWord}>Secret word: {secretWord}</Text>
          {eliminatedPlayer ? (
            <Text style={styles.handoverText}>
              {eliminatedPlayer.name} was eliminated and was {eliminatedPlayer.imposter ? 'an imposter' : 'not an imposter'}.
            </Text>
          ) : (
            <Text style={styles.handoverText}>The tie left no one eliminated.</Text>
          )}
          <GlassButton title="PLAY AGAIN" onPress={() => setStage('SETUP')} />
          <GlassButton title="BACK TO CATALOG" variant="secondary" onPress={() => navigation.navigate('GameCatalog')} />
        </GlassCard>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  leaveCorner: {
    position: 'absolute',
    top: 18,
    right: 18,
    zIndex: 10,
    minWidth: 64,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.35)',
    backgroundColor: 'rgba(239,68,68,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leaveText: { color: '#EF4444', fontWeight: '900', fontSize: 11 },
  container: { padding: spacing.lg, gap: 14, paddingBottom: 40 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  card: { padding: spacing.lg, gap: 12 },
  handoverCard: { width: '100%', maxWidth: 520, alignItems: 'center', padding: spacing.xl, gap: 16 },
  kicker: { color: colors.primaryLight, fontWeight: '800', letterSpacing: 1.2, textAlign: 'center' },
  title: { color: colors.textPrimary, fontSize: 30, fontWeight: '900', textAlign: 'center' },
  label: { color: colors.textSecondary, fontSize: 12, fontWeight: '800', letterSpacing: 0.8 },
  input: { width: '100%', minHeight: 48, color: colors.textPrimary, backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, paddingVertical: 12 },
  namesInput: { minHeight: 110, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 14, paddingVertical: 9 },
  chipActive: { borderColor: colors.primary, backgroundColor: colors.primaryMuted },
  chipText: { color: colors.textSecondary, fontWeight: '800' },
  chipTextActive: { color: colors.textPrimary },
  handoverTitle: { color: colors.textPrimary, fontSize: 26, fontWeight: '900', textAlign: 'center' },
  handoverText: { color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  revealName: { color: colors.textPrimary, fontSize: 24, fontWeight: '900' },
  roleText: { color: colors.primaryLight, fontSize: 22, fontWeight: '900' },
  imposterText: { color: colors.danger },
  crewmateText: { color: colors.success },
  secretWord: { color: colors.textPrimary, fontSize: 20, fontWeight: '900', textAlign: 'center' },
  clueCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  clueName: { color: colors.textSecondary, fontWeight: '800' },
  clueText: { color: colors.textPrimary, fontSize: 18, fontWeight: '900' },
  voteCard: { borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, padding: 16 },
  voteCardActive: { borderColor: colors.primary, backgroundColor: colors.primaryMuted },
  voteName: { color: colors.textPrimary, fontWeight: '800', textAlign: 'center' },
  voteNameActive: { color: colors.primaryLight },
  resultTitle: { fontSize: 30, fontWeight: '900', textAlign: 'center' },
});
