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
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery } from '@tanstack/react-query';
import { challengeApi } from '../../services/api';
import { useActivityStore } from '../../store/activityStore';
import { useTheme } from '../../theme/useTheme';

type TabType = 'daily' | 'weekly' | 'monthly';

type Challenge = {
  id: string;
  title: string;
  description: string;
  type: TabType;
  category: string;
  progress: number;
  target: number;
  points: number;
  emoji: string;
  accentColor: string;
  isCompleted: boolean;
};

const CATEGORY_STYLE: Record<string, { emoji: string; color: string }> = {
  steps:          { emoji: '👟', color: '#00C897' },
  stretch:        { emoji: '🧘', color: '#00C897' },
  breaks:         { emoji: '🔥', color: '#F59E0B' },
  walk:           { emoji: '🚶', color: '#10B981' },
  stairs:         { emoji: '🪜', color: '#8B5CF6' },
  water:          { emoji: '💧', color: '#3B82F6' },
  active_minutes: { emoji: '⚡', color: '#6C3AE0' },
};

const FALLBACK_CHALLENGES: Record<
  TabType,
  { id: string; title: string; description: string; category: string; target: number; points: number }[]
> = {
  daily: [
    { id: '1', title: 'Early Bird Breaks', description: 'Complete 3 active breaks', category: 'breaks', target: 3, points: 150 },
    { id: '2', title: 'Daily Step Sprint', description: 'Walk 3,000 steps today', category: 'steps', target: 3000, points: 200 },
    { id: '3', title: 'Hydration Hero', description: 'Log 2,000 ml of water', category: 'water', target: 2000, points: 150 },
    { id: '4', title: 'Stretch Master', description: 'Complete 5 stretch minutes', category: 'stretch', target: 5, points: 120 },
  ],
  weekly: [
    { id: '5', title: 'Campus 20K Step Sprint', description: 'Walk 20,000 steps this week', category: 'steps', target: 20000, points: 500 },
    { id: '6', title: 'Stretch Master Week', description: 'Complete 15 stretch breaks', category: 'stretch', target: 15, points: 250 },
    { id: '7', title: 'Hydration Streak', description: 'Log 10,000 ml water this week', category: 'water', target: 10000, points: 200 },
  ],
  monthly: [
    { id: '8', title: 'Monthly 50K Club', description: 'Walk 50,000 steps this month', category: 'steps', target: 50000, points: 1000 },
    { id: '9', title: '60 Break Champion', description: 'Complete 60 active breaks', category: 'breaks', target: 60, points: 600 },
  ],
};

export default function ChallengesScreen() {
  const navigation = useNavigation<any>();
  const [activeTab, setActiveTab] = useState<TabType>('daily');
  const { todayStats } = useActivityStore();
  const { colors, isDarkMode } = useTheme();

  const TABS: { key: TabType; label: string }[] = [
    { key: 'daily', label: 'Daily' },
    { key: 'weekly', label: 'Weekly' },
    { key: 'monthly', label: 'Monthly' },
  ];

  const { data: serverData, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['challenges', activeTab],
    queryFn: async () => {
      try {
        const res = await challengeApi.get(activeTab);
        if (res.data?.success && Array.isArray(res.data?.data) && res.data.data.length > 0) {
          return res.data.data;
        }
      } catch (err) {
        console.warn('Backend challenges fetch error:', err);
      }
      return null;
    },
  });

  const challenges: Challenge[] = useMemo(() => {
    if (serverData && serverData.length > 0) {
      return serverData.map((c: any) => {
        const cat = c.category || 'breaks';
        const styleCfg = CATEGORY_STYLE[cat] || CATEGORY_STYLE.breaks;
        const currentVal = c.progress?.currentValue ?? 0;
        const targetVal = c.targetValue || 1;
        const completed = Boolean(c.progress?.isCompleted) || currentVal >= targetVal;

        return {
          id: c.id,
          title: c.title,
          description: c.description || `Target: ${targetVal.toLocaleString()}`,
          type: activeTab,
          category: cat,
          progress: currentVal,
          target: targetVal,
          points: c.points || 100,
          emoji: styleCfg.emoji,
          accentColor: styleCfg.color,
          isCompleted: completed,
        };
      });
    }

    return FALLBACK_CHALLENGES[activeTab].map((f) => {
      const styleCfg = CATEGORY_STYLE[f.category] || CATEGORY_STYLE.breaks;
      let currentVal = 0;
      if (f.category === 'breaks') currentVal = todayStats.breaksTaken || 0;
      else if (f.category === 'steps') currentVal = todayStats.stepsWalked || 0;
      else if (f.category === 'water') currentVal = todayStats.waterConsumed || 0;
      else if (f.category === 'stretch') currentVal = Math.min((todayStats.breaksTaken || 0) * 2, f.target);

      return {
        id: f.id,
        title: f.title,
        description: f.description,
        type: activeTab,
        category: f.category,
        progress: currentVal,
        target: f.target,
        points: f.points,
        emoji: styleCfg.emoji,
        accentColor: styleCfg.color,
        isCompleted: currentVal >= f.target,
      };
    });
  }, [serverData, activeTab, todayStats]);

  const featured = challenges[0];
  const listItems = challenges.slice(1);
  const activeCount = challenges.filter((c) => !c.isCompleted).length;

  const handleChallengePress = (item: Challenge) => {
    if (item.isCompleted) {
      Alert.alert(
        'Challenge Completed! 🏆',
        `You conquered "${item.title}" and earned +${item.points} bonus points!`
      );
      return;
    }

    Alert.alert(
      item.title,
      `Progress: ${item.progress.toLocaleString()} / ${item.target.toLocaleString()}\nReward: +${item.points} pts\n\nStart an activity break now to advance this challenge?`,
      [
        { text: 'Later', style: 'cancel' },
        {
          text: 'Start Break',
          onPress: () => navigation.navigate('ActivityBreak', { type: item.category }),
        },
      ]
    );
  };

  const featuredPct = featured
    ? Math.min(100, Math.round((featured.progress / Math.max(1, featured.target)) * 100))
    : 0;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

      <FlatList
        data={listItems}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => { refetch(); }}
            colors={['#6C3AE0']}
            tintColor="#6C3AE0"
          />
        }
        ListHeaderComponent={
          <View>
            {/* Header */}
            <View style={styles.headerRow}>
              <View>
                <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Challenges</Text>
                <Text style={[styles.headerSub, { color: colors.textSecondary }]}>Compete &amp; earn bonus rewards</Text>
              </View>
              <View style={[styles.activePill, { backgroundColor: isDarkMode ? 'rgba(108, 58, 224, 0.22)' : '#EDE9FE' }]}>
                <Text style={[styles.activePillText, { color: colors.primary }]}>{activeCount} Active</Text>
              </View>
            </View>

            {/* Featured Gradient Card */}
            {featured && (
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={() => handleChallengePress(featured)}
                style={styles.featuredWrap}
              >
                <LinearGradient
                  colors={['#6C3AE0', '#8A7DF0']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.featuredCard}
                >
                  <View style={styles.featuredBadge}>
                    <Text style={styles.featuredBadgeText}>
                      FEATURED • {activeTab === 'daily' ? 'TODAY' : activeTab === 'weekly' ? 'THIS WEEK' : 'THIS MONTH'}
                    </Text>
                  </View>
                  <Text style={styles.featuredTitle}>{featured.title}</Text>
                  <Text style={styles.featuredSub}>
                    {featured.progress.toLocaleString()} / {featured.target.toLocaleString()} • +{featured.points} bonus pts
                  </Text>
                  <View style={styles.featuredTrack}>
                    <View style={[styles.featuredFill, { width: `${featuredPct}%` }]} />
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            )}

            {/* Tab Switcher */}
            <View style={styles.tabRow}>
              {TABS.map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    style={[
                      styles.tabPill,
                      !active && { backgroundColor: colors.surface, borderColor: colors.border },
                      active && [styles.tabPillActive, { backgroundColor: colors.primary }],
                    ]}
                    activeOpacity={0.8}
                    onPress={() => setActiveTab(tab.key)}
                  >
                    <Text style={[styles.tabLabel, { color: colors.textSecondary }, active && styles.tabLabelActive]}>
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {isLoading && (
              <ActivityIndicator size="small" color="#6C3AE0" style={{ marginBottom: 12 }} />
            )}
          </View>
        }
        renderItem={({ item }) => {
          const pct = Math.min(100, Math.round((item.progress / Math.max(1, item.target)) * 100));
          return (
            <TouchableOpacity
              style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
              activeOpacity={0.8}
              onPress={() => handleChallengePress(item)}
            >
              <View style={styles.cardTop}>
                <Text style={[styles.cardTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                  {item.emoji}  {item.title}
                </Text>
                <View style={[styles.ptsPill, { backgroundColor: `${item.accentColor}18` }]}>
                  <Text style={[styles.ptsText, { color: item.accentColor }]}>
                    {item.isCompleted ? '✓ Done' : `+${item.points} pts`}
                  </Text>
                </View>
              </View>

              <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                {item.description} •{' '}
                <Text style={[styles.cardSubBold, { color: colors.textPrimary }]}>
                  {item.progress.toLocaleString()} / {item.target.toLocaleString()}
                </Text>
              </Text>

              <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${pct}%`, backgroundColor: item.accentColor },
                  ]}
                />
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F3FF' },
  list: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 100,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 24,
    color: '#1A1A2E',
  },
  headerSub: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12.5,
    color: '#8888AA',
    marginTop: 1,
  },
  activePill: {
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  activePillText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12,
    color: '#6C3AE0',
  },
  featuredWrap: {
    marginBottom: 16,
    borderRadius: 20,
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 5,
  },
  featuredCard: {
    borderRadius: 20,
    padding: 18,
  },
  featuredBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 10,
  },
  featuredBadgeText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 10.5,
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  featuredTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 19,
    color: '#FFFFFF',
    marginBottom: 4,
  },
  featuredSub: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 14,
  },
  featuredTrack: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  featuredFill: {
    height: '100%',
    backgroundColor: '#00C897',
    borderRadius: 4,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  tabPill: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#ECEAF8',
  },
  tabPillActive: {
    backgroundColor: '#6C3AE0',
    borderColor: '#6C3AE0',
  },
  tabLabel: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12.5,
    color: '#8888AA',
  },
  tabLabelActive: {
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#ECEAF8',
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    fontFamily: 'Poppins-Bold',
    fontSize: 14.5,
    color: '#1A1A2E',
  },
  ptsPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  ptsText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 11.5,
  },
  cardSub: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: '#8888AA',
    marginBottom: 10,
  },
  cardSubBold: {
    fontFamily: 'Poppins-SemiBold',
    color: '#1A1A2E',
  },
  progressTrack: {
    height: 7,
    backgroundColor: '#ECEAF8',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
});
