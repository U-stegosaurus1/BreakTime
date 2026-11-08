import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { challengeApi } from '../../services/api';
import { useActivityStore } from '../../store/activityStore';
import {
  WalkIcon,
  FootstepsIcon,
  StretchIcon,
  StairsIcon,
  WaterIcon,
} from '../../components/icons/ActivityIcons';

type TabType = 'daily' | 'weekly' | 'monthly';

type Challenge = {
  id: string;
  title: string;
  type: TabType;
  category: string;
  progress: number;
  target: number;
  points: number;
  iconComp: React.ComponentType<{ size?: number }>;
  iconBg: string;
  isCompleted: boolean;
};

// Map activity category/icon to SVG icon component
const CATEGORY_ICONS: Record<string, { comp: React.ComponentType<{ size?: number }>; bg: string }> = {
  steps:          { comp: FootstepsIcon, bg: '#E6F8F3' },
  stretch:        { comp: StretchIcon,   bg: '#FFF6E5' },
  breaks:         { comp: WalkIcon,      bg: '#F0EDFF' },
  walk:           { comp: WalkIcon,      bg: '#F0EDFF' },
  stairs:         { comp: StairsIcon,    bg: '#F5F3FF' },
  water:          { comp: WaterIcon,     bg: '#EBF4FF' },
  active_minutes: { comp: FootstepsIcon, bg: '#E6F8F3' },
};

// Curated challenges fallback
const FALLBACK_CHALLENGES: Record<TabType, { id: string; title: string; category: string; target: number; points: number }[]> = {
  daily: [
    { id: '1', title: 'Complete 3 Activity Breaks', category: 'breaks',  target: 3,    points: 30 },
    { id: '2', title: 'Walk 2,000 Steps',           category: 'steps',   target: 2000, points: 20 },
    { id: '3', title: 'Stretch for 5 Minutes',      category: 'stretch', target: 5,    points: 15 },
    { id: '4', title: 'Climb 10 Flights of Stairs', category: 'breaks',  target: 10,   points: 20 },
  ],
  weekly: [
    { id: '5', title: 'Walk 15,000 Steps',        category: 'steps',  target: 15000, points: 50 },
    { id: '6', title: 'Complete 15 Breaks',       category: 'breaks', target: 15,    points: 60 },
    { id: '7', title: 'Drink 14 Glasses of Water',category: 'water',  target: 14,    points: 40 },
  ],
  monthly: [
    { id: '8', title: 'Walk 50,000 Steps',   category: 'steps',  target: 50000, points: 200 },
    { id: '9', title: 'Complete 60 Breaks',  category: 'breaks', target: 60,    points: 150 },
  ],
};

function ProgressLabel({ item }: { item: Challenge }) {
  if (item.isCompleted) return <Text style={styles.completedText}>Completed</Text>;
  const hasProgress = item.progress > 0;
  return (
    <Text style={hasProgress ? styles.progressActive : styles.progressGrey}>
      {item.progress.toLocaleString()}/{item.target.toLocaleString()}
    </Text>
  );
}

export default function ChallengesScreen() {
  const navigation = useNavigation<any>();
  const [activeTab, setActiveTab] = useState<TabType>('daily');
  const { todayStats } = useActivityStore();

  const TABS: { key: TabType; label: string }[] = [
    { key: 'daily',   label: 'Daily'   },
    { key: 'weekly',  label: 'Weekly'  },
    { key: 'monthly', label: 'Monthly' },
  ];

  // Fetch real challenges from backend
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

  // Map server or fallback data
  const challenges: Challenge[] = useMemo(() => {
    if (serverData && serverData.length > 0) {
      return serverData.map((c: any) => {
        const cat = c.category || 'breaks';
        const iconConfig = CATEGORY_ICONS[cat] || CATEGORY_ICONS.breaks;
        const currentVal = c.progress?.currentValue ?? 0;
        const targetVal  = c.targetValue || 1;
        const completed  = c.progress?.isCompleted || currentVal >= targetVal;

        return {
          id: c.id,
          title: c.title,
          type: activeTab,
          category: cat,
          progress: currentVal,
          target: targetVal,
          points: c.points || 20,
          iconComp: iconConfig.comp,
          iconBg: iconConfig.bg,
          isCompleted: completed,
        };
      });
    }

    // Fallback computed from actual todayStats
    return FALLBACK_CHALLENGES[activeTab].map(f => {
      const iconConfig = CATEGORY_ICONS[f.category] || CATEGORY_ICONS.breaks;
      let currentVal = 0;
      if (f.category === 'breaks') currentVal = todayStats.breaksTaken || 0;
      else if (f.category === 'steps') currentVal = todayStats.stepsWalked || 0;
      else if (f.category === 'water') currentVal = todayStats.waterConsumed || 0;
      else if (f.category === 'stretch') currentVal = Math.min(todayStats.breaksTaken * 3, f.target);

      const completed = currentVal >= f.target;

      return {
        id: f.id,
        title: f.title,
        type: activeTab,
        category: f.category,
        progress: currentVal,
        target: f.target,
        points: f.points,
        iconComp: iconConfig.comp,
        iconBg: iconConfig.bg,
        isCompleted: completed,
      };
    });
  }, [serverData, activeTab, todayStats]);

  const handleChallengePress = (item: Challenge) => {
    if (item.isCompleted) {
      Alert.alert('Challenge Completed! 🏆', `You've conquered "${item.title}" and earned +${item.points} points!`);
      return;
    }

    Alert.alert(
      item.title,
      `Progress: ${item.progress.toLocaleString()} / ${item.target.toLocaleString()}\nReward: +${item.points} pts\n\nWould you like to start a break activity now?`,
      [
        { text: 'Later', style: 'cancel' },
        {
          text: 'Start Break',
          onPress: () => {
            navigation.navigate('ActivityBreak', { type: item.category });
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={styles.root}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Challenges</Text>
          <Text style={styles.headerSub}>Complete challenges to earn extra points & level up</Text>
        </View>

        {/* Tab Row */}
        <View style={styles.tabRow}>
          {TABS.map(tab => {
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.tabPill, active && styles.tabPillActive]}
                activeOpacity={0.8}
                onPress={() => setActiveTab(tab.key)}
              >
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Loading Indicator */}
        {isLoading && (
          <ActivityIndicator size="small" color="#6C3AE0" style={{ marginVertical: 12 }} />
        )}

        {/* Challenge List */}
        <FlatList
          data={challenges}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => refetch()}
              colors={['#6C3AE0']}
              tintColor="#6C3AE0"
            />
          }
          renderItem={({ item }) => {
            const IconComp = item.iconComp;
            return (
              <TouchableOpacity
                style={styles.card}
                activeOpacity={0.75}
                onPress={() => handleChallengePress(item)}
              >
                <View style={[styles.iconBox, { backgroundColor: item.iconBg }]}>
                  <IconComp size={26} />
                </View>

                <View style={styles.cardBody}>
                  <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
                  <ProgressLabel item={item} />
                </View>

                <View style={styles.ptsPill}>
                  <Text style={styles.pts}>+{item.points} pts</Text>
                </View>
              </TouchableOpacity>
            );
          }}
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
  separator: {
    height: 12,
  },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F0EFF5',
    shadowColor: '#1A1A2E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  cardBody: {
    flex: 1,
  },
  cardTitle: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 14,
    color: '#1A1A2E',
    marginBottom: 4,
  },

  progressActive: {
    fontFamily: 'Poppins-Medium',
    fontSize: 12,
    color: '#6C3AE0',
  },
  progressGrey: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: '#9890B8',
  },
  completedText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 12,
    color: '#00C897',
  },

  ptsPill: {
    backgroundColor: '#FFF8E7',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    marginLeft: 8,
  },
  pts: {
    fontFamily: 'Poppins-Bold',
    fontSize: 13,
    color: '#F59E0B',
  },
});
