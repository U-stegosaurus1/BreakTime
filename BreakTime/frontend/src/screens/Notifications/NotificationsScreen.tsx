import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  StatusBar, ActivityIndicator, RefreshControl, Alert
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { notificationApi } from '../../services/api';
import { useTheme } from '../../theme/useTheme';

type Notification = {
  id: string;
  type: 'achievement' | 'reminder' | 'social' | 'reward';
  title: string;
  message: string;
  time: string;
  isRead: boolean;
};

// Icon config per notification type
const ICON_MAP: Record<string, { icon: string; color: string; bg: string }> = {
  achievement: { icon: 'trophy',         color: '#F59E0B', bg: '#FFF4E5' },
  reminder:    { icon: 'notifications',  color: '#6C3AE0', bg: '#EAE6FF' },
  social:      { icon: 'people',         color: '#00C897', bg: '#E6F8F3' },
  reward:      { icon: 'gift',           color: '#3B82F6', bg: '#EBF4FF' },
};

const DEFAULT_NOTIFICATIONS: Notification[] = [
  { id: '1', type: 'reminder',    title: 'Break Time Reminder ⏰', message: 'You have been seated for 45 minutes. Take a 2-minute stretch break!', time: 'Just now', isRead: false },
  { id: '2', type: 'achievement', title: 'Momentum Building 🔥',  message: 'Keep taking active breaks between study sessions to level up your streak!', time: '1 hr ago', isRead: false },
  { id: '3', type: 'reward',      title: 'Vouchers Available 🎁',  message: 'Check out the Rewards store to spend your earned break points!', time: 'Yesterday', isRead: true },
];

export default function NotificationsScreen() {
  const navigation = useNavigation<any>();
  const { colors, isDarkMode } = useTheme();
  const queryClient = useQueryClient();

  // Fetch real notifications from backend
  const { data: serverNotifs, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      try {
        const res = await notificationApi.getAll();
        if (res.data?.success && Array.isArray(res.data?.data) && res.data.data.length > 0) {
          return res.data.data;
        }
      } catch (err) {
        console.warn('Backend notifications query error:', err);
      }
      return null;
    },
  });

  // Mark single read mutation
  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationApi.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  // Mark all read mutation
  const markAllReadMutation = useMutation({
    mutationFn: () => notificationApi.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const notifications: Notification[] = useMemo(() => {
    if (serverNotifs && serverNotifs.length > 0) {
      return serverNotifs.map((n: any) => ({
        id: n.id,
        type: (n.type as any) || 'reminder',
        title: n.title || 'Notification',
        message: n.body || n.message || '',
        time: n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recently',
        isRead: Boolean(n.isRead),
      }));
    }
    return DEFAULT_NOTIFICATIONS;
  }, [serverNotifs]);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const handleMarkRead = (id: string) => {
    markReadMutation.mutate(id);
  };

  const handleMarkAllRead = () => {
    markAllReadMutation.mutate();
  };

  const unread = notifications.filter(n => !n.isRead);
  const read   = notifications.filter(n => n.isRead);

  const handleNotifPress = (item: Notification) => {
    handleMarkRead(item.id);
    if (item.type === 'reminder') {
      Alert.alert(item.title, item.message, [
        { text: 'Close', style: 'cancel' },
        {
          text: 'Take a Break',
          onPress: () => navigation.navigate('ActivityBreak', { type: 'shoulder_rolls' }),
        },
      ]);
    } else if (item.type === 'reward') {
      navigation.navigate('Rewards');
    } else if (item.type === 'achievement') {
      navigation.navigate('Badges');
    } else {
      Alert.alert(item.title, item.message);
    }
  };

  const renderItem = ({ item }: { item: Notification }) => {
    const meta = ICON_MAP[item.type] || ICON_MAP.reminder;
    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => handleNotifPress(item)}
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderLeftColor: item.isRead ? 'transparent' : colors.primary,
          },
        ]}
      >
        <View style={[styles.iconWrap, { backgroundColor: isDarkMode ? `${meta.color}26` : meta.bg }]}>
          <Ionicons name={meta.icon as any} size={22} color={meta.color} />
        </View>
        <View style={styles.notifInfo}>
          <View style={styles.notifTopRow}>
            <Text style={[styles.notifTitle, { color: colors.textPrimary }]} numberOfLines={1}>{item.title}</Text>
            {!item.isRead && <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />}
          </View>
          <Text style={[styles.notifMsg, { color: colors.textSecondary }]} numberOfLines={2}>{item.message}</Text>
          <Text style={[styles.notifTime, { color: colors.textTertiary }]}>{item.time}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.iconBtn, { backgroundColor: colors.surface }]}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <View>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Notifications</Text>
          {unreadCount > 0 && (
            <Text style={[styles.unreadLabel, { color: colors.textSecondary }]}>{unreadCount} unread</Text>
          )}
        </View>
        <TouchableOpacity
          style={[styles.iconBtn, { backgroundColor: colors.surface }]}
          onPress={handleMarkAllRead}
          activeOpacity={0.7}
        >
          <Ionicons name="checkmark-done-outline" size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {isLoading && (
        <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: 12 }} />
      )}

      <FlatList
        data={[...unread, ...read]}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => { refetch(); }}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={unread.length > 0 ? (
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>NEW ALERTS</Text>
        ) : undefined}
        ItemSeparatorComponent={() => <View style={[styles.separator, { backgroundColor: colors.border }]} />}
        renderItem={renderItem}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons name="notifications-off-outline" size={64} color={colors.textTertiary} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>All Caught Up!</Text>
            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>You have no new notifications. Keep staying active!</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16,
    borderBottomWidth: 1,
  },
  iconBtn:     { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Poppins-Bold', fontSize: 20, textAlign: 'center' },
  unreadLabel: { fontFamily: 'Poppins-Medium', fontSize: 12, textAlign: 'center' },

  sectionLabel: {
    fontFamily: 'Poppins-Bold', fontSize: 11, letterSpacing: 1,
    textTransform: 'uppercase', paddingHorizontal: 24, marginBottom: 12, marginTop: 8
  },
  listContent:  { paddingTop: 8, paddingBottom: 120 },
  separator:    { height: 1, marginHorizontal: 24 },

  card: {
    flexDirection: 'row', padding: 16, paddingHorizontal: 20,
    borderLeftWidth: 4,
  },
  iconWrap: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  notifInfo:   { flex: 1 },
  notifTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  notifTitle:  { fontFamily: 'Poppins-Bold', fontSize: 14, flex: 1 },
  unreadDot:   { width: 8, height: 8, borderRadius: 4, marginLeft: 8 },
  notifMsg:    { fontFamily: 'Poppins-Medium', fontSize: 13, lineHeight: 18, marginBottom: 6 },
  notifTime:   { fontFamily: 'Poppins-Medium', fontSize: 11 },

  emptyWrap:  { alignItems: 'center', paddingTop: 100, paddingHorizontal: 40, gap: 16 },
  emptyTitle: { fontFamily: 'Poppins-Bold', fontSize: 20 },
  emptyDesc:  { fontFamily: 'Poppins-Medium', fontSize: 14, textAlign: 'center', lineHeight: 22 },
});
