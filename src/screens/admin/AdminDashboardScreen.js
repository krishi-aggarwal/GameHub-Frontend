import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import Screen from '../../components/Screen';
import GlassCard from '../../components/GlassCard';
import GlassButton from '../../components/GlassButton';
import {
  getAdminRooms,
  getAdminStats,
  getAdminUsers,
  setAdminUserSuspended,
  terminateAdminRoom,
} from '../../api/adminApi';
import { getApiErrorMessage } from '../../api/apiUtils';
import { useToast } from '../../context/ToastContext';
import colors from '../../theme/colors';
import spacing from '../../theme/spacing';

export default function AdminDashboardScreen({ navigation }) {
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [nextStats, nextUsers, nextRooms] = await Promise.all([
        getAdminStats(),
        getAdminUsers(),
        getAdminRooms(),
      ]);
      setStats(nextStats);
      setUsers(nextUsers);
      setRooms(nextRooms);
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not load admin data.'));
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { load(); }, [load]);

  async function toggleUser(user) {
    try {
      await setAdminUserSuspended(user.userId, !user.suspended);
      showToast(user.suspended ? 'User reactivated.' : 'User suspended.', 'success');
      await load();
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not update user.'));
    }
  }

  async function terminateRoom(roomCode) {
    try {
      await terminateAdminRoom(roomCode);
      showToast(`Room ${roomCode} terminated.`, 'success');
      await load();
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not terminate room.'));
    }
  }

  if (loading) {
    return <Screen><View style={styles.centered}><ActivityIndicator color={colors.primary} /></View></Screen>;
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.kicker}>ADMIN CONTROL</Text>
            <Text style={styles.title}>Platform overview</Text>
          </View>
          <GlassButton title="GAME CATALOG" size="small" variant="secondary"
            onPress={() => navigation.navigate('AdminGames')} />
        </View>

        <View style={styles.statsGrid}>
          {[
            ['Users', stats?.totalUsers],
            ['Active', stats?.activeUsers],
            ['Matches', stats?.totalMatches],
            ['Active rooms', stats?.activeRooms],
          ].map(([label, value]) => (
            <GlassCard key={label} style={styles.stat}>
              <Text style={styles.statValue}>{value ?? 0}</Text>
              <Text style={styles.statLabel}>{label}</Text>
            </GlassCard>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Users</Text>
        {users.map((user) => (
          <GlassCard key={user.userId} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{user.displayName || user.username}</Text>
              <Text style={styles.rowMeta}>{user.username} · {user.role} · {user.experiencePoints} XP</Text>
            </View>
            <Pressable
              onPress={() => toggleUser(user)}
              style={[styles.action, user.suspended && styles.actionActive]}
            >
              <Text style={styles.actionText}>{user.suspended ? 'REACTIVATE' : 'SUSPEND'}</Text>
            </Pressable>
          </GlassCard>
        ))}

        <Text style={styles.sectionTitle}>Rooms</Text>
        {rooms.map((room) => (
          <GlassCard key={room.roomCode} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{room.roomCode} · {room.gameName}</Text>
              <Text style={styles.rowMeta}>{room.status} · Host: {room.hostUsername}</Text>
            </View>
            {room.status !== 'CANCELLED' && (
              <Pressable onPress={() => terminateRoom(room.roomCode)} style={styles.dangerAction}>
                <Text style={styles.actionText}>TERMINATE</Text>
              </Pressable>
            )}
          </GlassCard>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: 12, paddingBottom: 40 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kicker: { color: colors.primaryLight, fontWeight: '800', letterSpacing: 1 },
  title: { color: colors.textPrimary, fontSize: 28, fontWeight: '900' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { width: 150, alignItems: 'center', padding: 14 },
  statValue: { color: colors.textPrimary, fontSize: 24, fontWeight: '900' },
  statLabel: { color: colors.textSecondary },
  sectionTitle: { color: colors.textPrimary, fontSize: 20, fontWeight: '900', marginTop: 12 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 10 },
  rowTitle: { color: colors.textPrimary, fontWeight: '900' },
  rowMeta: { color: colors.textSecondary, marginTop: 3 },
  action: { borderRadius: 10, borderWidth: 1, borderColor: colors.danger, paddingHorizontal: 10, paddingVertical: 8 },
  actionActive: { borderColor: colors.success },
  dangerAction: { borderRadius: 10, backgroundColor: colors.danger, paddingHorizontal: 10, paddingVertical: 8 },
  actionText: { color: colors.textPrimary, fontSize: 12, fontWeight: '900' },
});
