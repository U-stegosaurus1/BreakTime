import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  Alert,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { badgeApi } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../theme/useTheme';
import {
  StarterBadge,
  StreakBadge,
  EarlyBirdBadge,
  Streak14Badge,
  Streak30Badge,
  MarathonBadge,
  Streak3Badge,
  NightOwlBadge,
  WeekendWarriorBadge,
  Activities10Badge,
  Activities50Badge,
  Points5000Badge,
  GenericBadge,
} from '../../components/icons/BadgeIcons';

const { width } = Dimensions.get('window');
const BADGE_SIZE = (width - 72) / 3;

type BadgeItem = {
  id: string;
  title: string;
  status: string;
  earned: boolean;
  component: React.ComponentType<{ size?: number; earned?: boolean }>;
};

const ALL_DEFINED_BADGES: { id: string; title: string; requirement: string; reqStreak?: number; reqPoints?: number; component: any }[] = [
  { id: '1',  title: 'Starter',         requirement: 'Earned on first activity logged', reqPoints: 10, component: StarterBadge },
  { id: '2',  title: '3 Day Kickstart', requirement: 'Maintain a 3-day streak',         reqStreak: 3,  component: Streak3Badge },
  { id: '3',  title: '7 Day Streak',    requirement: 'Maintain a 7-day streak',         reqStreak: 7,  component: StreakBadge },
  { id: '4',  title: '14 Day Streak',   requirement: 'Maintain a 14-day streak',        reqStreak: 14, component: Streak14Badge },
  { id: '5',  title: '30 Day Streak',   requirement: 'Maintain a 30-day streak',        reqStreak: 30, component: Streak30Badge },
  { id: '6',  title: 'Early Bird',      requirement: 'Log a break before 9 AM',         reqPoints: 50, component: EarlyBirdBadge },
  { id: '7',  title: 'Night Owl',       requirement: 'Log a break session after 9 PM',  reqPoints: 50, component: NightOwlBadge },
  { id: '8',  title: 'Weekend Warrior', requirement: 'Keep momentum on weekends',       reqPoints: 50, component: WeekendWarriorBadge },
  { id: '9',  title: 'Active Learner',  requirement: 'Log 10 total break sessions',                    component: Activities10Badge },
  { id: '10', title: 'Break Master',    requirement: 'Log 50 total break sessions',                    component: Activities50Badge },
  { id: '11', title: 'Marathon',        requirement: 'Reach 1,000 total points',        reqPoints: 1000, component: MarathonBadge },
  { id: '12', title: 'High Achiever',   requirement: 'Reach 5,000 total points',        reqPoints: 5000, component: Points5000Badge },
];

export default function BadgesScreen() {
  const { colors, isDarkMode } = useTheme();
  const navigation = useNavigation<any>();
  const { user } = useAuthStore();

  const { data: serverBadges, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['badges'],
    queryFn: async () => {
      try {
        const res = await badgeApi.getAll();
        if (res.data?.success && Array.isArray(res.data?.data) && res.data.data.length > 0) {
          return res.data.data;
        }
      } catch (err) {
        console.warn('Backend badges fetch error:', err);
      }
      return null;
    },
  });

  const { earnedList, lockedList } = useMemo(() => {
    const currentStreak = user?.currentStreak || 0;
    const currentPoints = user?.totalPoints || 0;

    const badges: BadgeItem[] = ALL_DEFINED_BADGES.map((b) => {
      let isEarned = false;

      // Check if server returned this badge as earned
      if (serverBadges && Array.isArray(serverBadges)) {
        const found = serverBadges.find((sb: any) => sb.name === b.title || sb.id === b.id);
        if (found) isEarned = Boolean(found.earned);
      }

      // Check local user milestones
      if (!isEarned) {
        if (b.reqStreak && currentStreak >= b.reqStreak) isEarned = true;
        if (b.reqPoints && currentPoints >= b.reqPoints) isEarned = true;
      }

      return {
        id: b.id,
        title: b.title,
        status: isEarned ? 'Earned' : b.requirement,
        earned: isEarned,
        component: b.component,
      };
    });

    return {
      earnedList: badges.filter(b => b.earned),
      lockedList: badges.filter(b => !b.earned),
    };
  }, [serverBadges, user]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={[styles.topBar, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.backBtn, { backgroundColor: colors.surface }]} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.topBarTitle, { color: colors.textPrimary }]}>Badges & Achievements</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => { refetch(); }}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {isLoading && (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: 12 }} />
        )}

        {/* ── MY BADGES ── */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>My Badges ({earnedList.length})</Text>
          <Text style={styles.viewAllText}>Unlocked</Text>
        </View>

        {earnedList.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: colors.surface }]}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Complete breaks and maintain your streak to unlock your first badge!</Text>
          </View>
        ) : (
          <View style={styles.badgeGrid}>
            {earnedList.map(badge => {
              const BadgeComp = badge.component;
              return (
                <TouchableOpacity
                  key={badge.id}
                  style={bs.wrap}
                  activeOpacity={0.8}
                  onPress={() => Alert.alert(`🏅 ${badge.title}`, `Status: Unlocked!\n${badge.status}`)}
                >
                  <View style={bs.iconContainer}>
                    <BadgeComp size={BADGE_SIZE - 16} earned={true} />
                  </View>
                  <Text style={[bs.title, { color: colors.textPrimary }]} numberOfLines={1}>{badge.title}</Text>
                  <Text style={[bs.status, { color: colors.textSecondary }]}>Earned</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* ── LOCKED BADGES ── */}
        <View style={[styles.sectionHeader, { marginTop: 36 }]}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Locked Badges ({lockedList.length})</Text>
        </View>

        <View style={styles.badgeGrid}>
          {lockedList.map(badge => {
            const BadgeComp = badge.component;
            return (
              <TouchableOpacity
                key={badge.id}
                style={bs.wrap}
                activeOpacity={0.8}
                onPress={() => Alert.alert(`🔒 ${badge.title}`, `Requirement: ${badge.status}`)}
              >
                <View style={[bs.iconContainer, { opacity: 0.5 }]}>
                  <BadgeComp size={BADGE_SIZE - 16} earned={false} />
                </View>
                <Text style={[bs.title, { color: colors.textPrimary }]} numberOfLines={1}>{badge.title}</Text>
                <Text style={[bs.status, { color: colors.textSecondary }]} numberOfLines={2}>{badge.status}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const bs = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    width: BADGE_SIZE,
    marginBottom: 20,
  },
  iconContainer: {
    width: BADGE_SIZE - 12,
    height: BADGE_SIZE - 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  title:  {
    fontFamily: 'Poppins-Bold',
    fontSize: 12,
    color: '#1A1A2E',
    textAlign: 'center',
    marginBottom: 2,
  },
  status: {
    fontFamily: 'Poppins-Regular',
    fontSize: 10,
    color: '#9890B8',
    textAlign: 'center',
  },
});

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0EFF5',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F5F3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 18,
    color: '#1A1A2E',
  },

  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 120,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sectionTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 18,
    color: '#1A1A2E',
  },
  viewAllText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 13,
    color: '#00C897',
  },

  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  emptyBox: {
    padding: 20,
    backgroundColor: '#F8F7FC',
    borderRadius: 16,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 13,
    color: '#9890B8',
    textAlign: 'center',
  },
});
