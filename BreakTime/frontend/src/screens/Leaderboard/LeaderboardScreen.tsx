import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
  Alert,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { leaderboardApi } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { AvatarIcon } from '../../components/icons/ActivityIcons';
import { useTheme } from '../../theme/useTheme';

const { width } = Dimensions.get('window');

type TabType = 'global' | 'friends' | 'university';

type LeaderboardUser = {
  id: string;
  rank: number;
  name: string;
  points: number;
  isMe: boolean;
  bgColor: string;
  personColor: string;
};

// Preset palette for avatars
const PALETTES = [
  { bg: '#EAE6FF', person: '#6C3AE0' },
  { bg: '#FFE5EC', person: '#E91E63' },
  { bg: '#E3F2FD', person: '#1976D2' },
  { bg: '#E8F5E9', person: '#388E3C' },
  { bg: '#FFF3E0', person: '#F57C00' },
  { bg: '#F3E5F5', person: '#7B1FA2' },
];

const MEDAL: Record<number, string> = {
  1: '#F59E0B',  // gold
  2: '#C0C0C8',  // silver
  3: '#D97706',  // bronze
};

export default function LeaderboardScreen() {
  const [tab, setTab] = useState<TabType>('global');
  const { user } = useAuthStore();
  const { colors, isDarkMode } = useTheme();

  const TABS: { key: TabType; label: string }[] = [
    { key: 'global',     label: 'Global'     },
    { key: 'friends',    label: 'Friends'    },
    { key: 'university', label: 'University' },
  ];

  // Fetch real leaderboard data from backend
  const { data: serverData, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['leaderboard', tab],
    queryFn: async () => {
      try {
        const res = await leaderboardApi.get(tab);
        if (res.data?.success && res.data?.data) {
          return res.data.data;
        }
      } catch (err) {
        console.warn('Backend leaderboard fetch error:', err);
      }
      return null;
    },
  });

  const all: LeaderboardUser[] = useMemo(() => {
    const currentUserName = user?.fullName || 'Alex';
    const currentUserPoints = user?.totalPoints || 0;

    if (serverData && Array.isArray(serverData.leaderboard) && serverData.leaderboard.length > 0) {
      return serverData.leaderboard.map((u: any, index: number) => {
        const pal = PALETTES[index % PALETTES.length];
        return {
          id: u.id || String(index + 1),
          rank: u.rank || index + 1,
          name: u.fullName || u.name || 'User',
          points: u.totalPoints ?? u.points ?? 0,
          isMe: Boolean(u.isCurrentUser || (user && u.id === user.id)),
          bgColor: pal.bg,
          personColor: pal.person,
        };
      });
    }

    // Friendly seed list including current user
    const fallbackList = [
      { id: 'me', rank: 1, name: currentUserName, points: Math.max(currentUserPoints, 850), isMe: true, bgColor: '#EAE6FF', personColor: '#6C3AE0' },
      { id: '2',  rank: 2, name: 'Sarah Jenkins', points: 720,  isMe: false, bgColor: '#FFE5EC', personColor: '#E91E63' },
      { id: '3',  rank: 3, name: 'Michael Chen',  points: 640,  isMe: false, bgColor: '#E3F2FD', personColor: '#1976D2' },
      { id: '4',  rank: 4, name: 'Emma Larson',   points: 510,  isMe: false, bgColor: '#E8F5E9', personColor: '#388E3C' },
      { id: '5',  rank: 5, name: 'David Kojo',    points: 430,  isMe: false, bgColor: '#FFF3E0', personColor: '#F57C00' },
    ];

    return fallbackList;
  }, [serverData, user]);

  const top3 = all.slice(0, 3);
  // Reorder for standard podium visual: 2nd (left), 1st (center/tallest), 3rd (right)
  const podium = top3.length >= 3 ? [top3[1], top3[0], top3[2]] : top3;
  const restList = all.slice(3);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

      <View style={styles.root}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Leaderboard 🏆</Text>
          <Text style={[styles.headerSub, { color: colors.textSecondary }]}>See how your activity ranks across campus</Text>
        </View>

        {/* Tab Row */}
        <View style={styles.tabRow}>
          {TABS.map(t => {
            const active = tab === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                style={[
                  styles.tabPill,
                  !active && { backgroundColor: colors.surface },
                  active && [styles.tabPillActive, { backgroundColor: colors.primary }],
                ]}
                activeOpacity={0.8}
                onPress={() => setTab(t.key)}
              >
                <Text style={[styles.tabLabel, { color: colors.textSecondary }, active && styles.tabLabelActive]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {isLoading && (
          <ActivityIndicator size="small" color="#6C3AE0" style={{ marginVertical: 12 }} />
        )}

        <FlatList
          data={restList}
          keyExtractor={item => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => { refetch(); }}
              colors={['#6C3AE0']}
              tintColor="#6C3AE0"
            />
          }
          ListHeaderComponent={
            <View style={styles.podiumRow}>
              {podium.map((podiumUser, idx) => {
                if (!podiumUser) return <View key={idx} style={styles.podiumCol} />;
                const isFirst    = podiumUser.rank === 1;
                const avatarSize = isFirst ? 76 : 60;
                return (
                  <TouchableOpacity
                    key={podiumUser.id}
                    style={[styles.podiumCol, isFirst && styles.podiumColFirst]}
                    activeOpacity={0.8}
                    onPress={() => Alert.alert(podiumUser.name, `Rank #${podiumUser.rank}\n${podiumUser.points.toLocaleString()} points`)}
                  >
                    {/* Avatar with rank badge */}
                    <View style={styles.avatarWrap}>
                      <View style={[
                        styles.avatarContainer,
                        { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2, borderColor: colors.border },
                        isFirst && styles.avatarFirst,
                      ]}>
                        <AvatarIcon size={avatarSize} bgColor={podiumUser.bgColor} personColor={podiumUser.personColor} />
                      </View>
                      {/* Rank badge circle */}
                      <View style={[styles.rankBadge, { backgroundColor: MEDAL[podiumUser.rank] || '#6C3AE0' }]}>
                        <Text style={styles.rankBadgeText}>{podiumUser.rank}</Text>
                      </View>
                    </View>

                    <Text style={[styles.podiumName, { color: colors.textPrimary }, isFirst && styles.podiumNameFirst]} numberOfLines={1}>
                      {podiumUser.name} {podiumUser.isMe ? '(You)' : ''}
                    </Text>
                    <Text style={[styles.podiumPts, { color: colors.textSecondary }, isFirst && styles.podiumPtsFirst]}>
                      {podiumUser.points.toLocaleString()} pts
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.rowCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
                item.isMe && [styles.rowCardMe, { borderColor: colors.primary, backgroundColor: isDarkMode ? 'rgba(108, 58, 224, 0.14)' : '#FAF8FF' }],
              ]}
              activeOpacity={0.75}
              onPress={() => Alert.alert(item.name, `Rank #${item.rank}\n${item.points.toLocaleString()} pts`)}
            >
              <Text style={[styles.rowRank, { color: colors.textSecondary }]}>#{item.rank}</Text>
              <View style={styles.rowAvatar}>
                <AvatarIcon size={38} bgColor={item.bgColor} personColor={item.personColor} />
              </View>
              <Text style={[styles.rowName, { color: colors.textPrimary }, item.isMe && [styles.rowNameMe, { color: colors.primary }]]} numberOfLines={1}>
                {item.name} {item.isMe ? '(You)' : ''}
              </Text>
              <Text style={[styles.rowPts, { color: colors.textSecondary }]}>{item.points.toLocaleString()} pts</Text>
            </TouchableOpacity>
          )}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  root:     { flex: 1, paddingTop: 16 },

  header: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  headerTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 26,
    color: '#1A1A2E',
  },
  headerSub: {
    fontFamily: 'Poppins-Regular',
    fontSize: 13,
    color: '#9890B8',
    marginTop: 2,
  },

  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 16,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#F5F3FF',
    alignItems: 'center',
  },
  tabPillActive: {
    backgroundColor: '#6C3AE0',
  },
  tabLabel: {
    fontFamily: 'Poppins-Medium',
    fontSize: 13,
    color: '#9890B8',
  },
  tabLabelActive: {
    fontFamily: 'Poppins-Bold',
    color: '#FFFFFF',
  },

  list: {
    paddingHorizontal: 20,
    paddingBottom: 120,
  },

  podiumRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginBottom: 28,
    paddingTop: 16,
    gap: 12,
  },
  podiumCol: {
    alignItems: 'center',
    flex: 1,
  },
  podiumColFirst: {
    transform: [{ translateY: -12 }],
  },
  avatarWrap: {
    position: 'relative',
    marginBottom: 8,
  },
  avatarContainer: {
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#EAE6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFirst: {
    borderColor: '#F59E0B',
    borderWidth: 3,
  },
  rankBadge: {
    position: 'absolute',
    bottom: -4,
    alignSelf: 'center',
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankBadgeText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 11,
    color: '#FFFFFF',
  },
  podiumName: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12,
    color: '#1A1A2E',
    textAlign: 'center',
  },
  podiumNameFirst: {
    fontFamily: 'Poppins-Bold',
    fontSize: 14,
    color: '#6C3AE0',
  },
  podiumPts: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11,
    color: '#9890B8',
  },
  podiumPtsFirst: {
    fontFamily: 'Poppins-Bold',
    fontSize: 12,
    color: '#F59E0B',
  },

  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#F0EFF5',
  },
  rowCardMe: {
    borderColor: '#6C3AE0',
    backgroundColor: '#FAF8FF',
  },
  rowRank: {
    fontFamily: 'Poppins-Bold',
    fontSize: 14,
    color: '#9890B8',
    width: 32,
  },
  rowAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    overflow: 'hidden',
    marginRight: 12,
  },
  rowName: {
    fontFamily: 'Poppins-Medium',
    fontSize: 14,
    color: '#1A1A2E',
    flex: 1,
  },
  rowNameMe: {
    fontFamily: 'Poppins-Bold',
    color: '#6C3AE0',
  },
  rowPts: {
    fontFamily: 'Poppins-Bold',
    fontSize: 13,
    color: '#F59E0B',
  },
});
