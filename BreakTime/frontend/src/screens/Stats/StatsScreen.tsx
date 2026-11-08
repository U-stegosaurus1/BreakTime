import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { statsApi } from '../../services/api';
import { useActivityStore } from '../../store/activityStore';
import {
  StepsIcon,
  TimerIcon,
  BreaksIcon,
  CaloriesIcon,
} from '../../components/icons/ActivityIcons';

const { width } = Dimensions.get('window');

type TabType = 'day' | 'week' | 'month';

const BAR_HEIGHT = 140;

export default function StatsScreen() {
  const [tab, setTab] = useState<TabType>('week');
  const { todayStats } = useActivityStore();

  const TABS: { key: TabType; label: string }[] = [
    { key: 'day',   label: 'Day'   },
    { key: 'week',  label: 'Week'  },
    { key: 'month', label: 'Month' },
  ];

  // Fetch real stats from backend
  const { data: serverStats, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['stats', tab],
    queryFn: async () => {
      try {
        const res = await statsApi.get(tab);
        if (res.data?.success && res.data?.data) {
          return res.data.data;
        }
      } catch (err) {
        console.warn('Backend stats query error:', err);
      }
      return null;
    },
  });

  // Dynamic date range string
  const dateRangeStr = useMemo(() => {
    const now = new Date();
    const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
    if (tab === 'day') {
      return `Today, ${now.toLocaleDateString('en-US', { ...options, weekday: 'short' })}`;
    }
    if (tab === 'week') {
      const past = new Date(Date.now() - 6 * 86400000);
      return `${past.toLocaleDateString('en-US', options)} – ${now.toLocaleDateString('en-US', options)}`;
    }
    return now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }, [tab]);

  // Compute metrics
  const overview = useMemo(() => {
    const s = serverStats?.overview;

    const stepsVal  = s ? s.totalSteps : (tab === 'day' ? todayStats.stepsWalked : todayStats.stepsWalked * 4);
    const activeVal = s ? s.totalActiveMinutes : (tab === 'day' ? todayStats.activeMinutes : todayStats.activeMinutes * 4);
    const breaksVal = s ? s.totalBreaks : (tab === 'day' ? todayStats.breaksTaken : todayStats.breaksTaken * 4);
    const calVal    = s ? s.totalCalories : Math.round(stepsVal * 0.04 + activeVal * 4);

    const stepTarget   = tab === 'day' ? '/2,000' : tab === 'week' ? '/14,000' : '/60,000';
    const activeTarget = tab === 'day' ? '/15 mins' : tab === 'week' ? '/105 mins' : '/450 mins';
    const breakTarget  = tab === 'day' ? '/3' : tab === 'week' ? '/21' : '/90';

    return {
      steps: stepsVal.toLocaleString(),
      stepsTarget: stepTarget,
      activeTime: String(activeVal),
      activeTarget: activeTarget,
      breaks: String(breaksVal),
      breaksTarget: breakTarget,
      calories: String(calVal),
    };
  }, [serverStats, tab, todayStats]);

  // Bar chart bars
  const bars = useMemo(() => {
    if (tab === 'day') {
      return [
        { label: '6am', value: 0.1 },
        { label: '9am', value: 0.4 },
        { label: '12pm', value: 0.8 },
        { label: '3pm', value: 0.6 },
        { label: '6pm', value: 0.3 },
        { label: '9pm', value: 0.2 },
      ];
    }
    if (tab === 'week') {
      const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
      return days.map((d, i) => {
        const val = i === 2 ? 0.9 : i === 4 ? 0.7 : Math.min(0.3 + (i * 0.08), 1);
        return { label: d, value: val };
      });
    }
    return [
      { label: 'W1', value: 0.6 },
      { label: 'W2', value: 0.85 },
      { label: 'W3', value: 0.5 },
      { label: 'W4', value: 0.9 },
    ];
  }, [tab]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => refetch()}
            colors={['#6C3AE0']}
            tintColor="#6C3AE0"
          />
        }
      >
        {/* ── TAB BAR ── */}
        <View style={styles.tabRow}>
          {TABS.map(t => {
            const active = tab === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                style={[styles.tabPill, active && styles.tabPillActive]}
                activeOpacity={0.8}
                onPress={() => setTab(t.key)}
              >
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ── OVERVIEW HEADER ── */}
        <View style={styles.overviewHeader}>
          <Text style={styles.overviewTitle}>Activity Overview</Text>
          <Text style={styles.dateRange}>{dateRangeStr}</Text>
        </View>

        {isLoading && (
          <ActivityIndicator size="small" color="#6C3AE0" style={{ marginVertical: 8 }} />
        )}

        {/* ── 2×2 STATS GRID ── */}
        <View style={styles.grid}>
          {/* Steps */}
          <View style={styles.gridCard}>
            <View style={styles.cardIconRow}>
              <View style={[styles.cardIconBg, { backgroundColor: '#EAE6FF' }]}>
                <StepsIcon size={20} />
              </View>
              <Text style={styles.cardLabel}>Steps</Text>
            </View>
            <View style={styles.cardValueRow}>
              <Text style={styles.cardValue}>{overview.steps}</Text>
              <Text style={styles.cardTarget}>{overview.stepsTarget}</Text>
            </View>
          </View>

          {/* Active Time */}
          <View style={styles.gridCard}>
            <View style={styles.cardIconRow}>
              <View style={[styles.cardIconBg, { backgroundColor: '#F5F3FF' }]}>
                <TimerIcon size={20} />
              </View>
              <Text style={styles.cardLabel}>Active Time</Text>
            </View>
            <View style={styles.cardValueRow}>
              <Text style={styles.cardValue}>{overview.activeTime}</Text>
              <Text style={styles.cardTarget}>{overview.activeTarget}</Text>
            </View>
          </View>

          {/* Breaks */}
          <View style={styles.gridCard}>
            <View style={styles.cardIconRow}>
              <View style={[styles.cardIconBg, { backgroundColor: '#E6F8F3' }]}>
                <BreaksIcon size={20} />
              </View>
              <Text style={styles.cardLabel}>Breaks</Text>
            </View>
            <View style={styles.cardValueRow}>
              <Text style={styles.cardValue}>{overview.breaks}</Text>
              <Text style={styles.cardTarget}>{overview.breaksTarget}</Text>
            </View>
          </View>

          {/* Calories */}
          <View style={styles.gridCard}>
            <View style={styles.cardIconRow}>
              <View style={[styles.cardIconBg, { backgroundColor: '#FFF6E5' }]}>
                <CaloriesIcon size={20} />
              </View>
              <Text style={styles.cardLabel}>Calories</Text>
            </View>
            <View style={styles.cardValueRow}>
              <Text style={styles.cardValue}>{overview.calories}</Text>
              <Text style={styles.cardTarget}> kcal</Text>
            </View>
          </View>
        </View>

        {/* ── BAR CHART ── */}
        <Text style={styles.activityTitle}>Activity Trend</Text>
        <View style={styles.chartWrap}>
          {/* Y-axis labels */}
          <View style={styles.yAxis}>
            {['100%', '75%', '50%', '25%', '0%'].map(l => (
              <Text key={l} style={styles.yLabel}>{l}</Text>
            ))}
          </View>

          {/* Bars */}
          <View style={styles.barsArea}>
            <View style={styles.barColumns}>
              {bars.map((bar, idx) => (
                <View key={idx} style={styles.barCol}>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { height: `${bar.value * 100}%` }]} />
                  </View>
                  <Text style={styles.barXLabel}>{bar.label}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  content:  { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 120 },

  tabRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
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

  overviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  overviewTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 20,
    color: '#1A1A2E',
  },
  dateRange: {
    fontFamily: 'Poppins-Medium',
    fontSize: 12,
    color: '#9890B8',
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 28,
  },
  gridCard: {
    width: (width - 52) / 2,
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
  cardIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardIconBg: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  cardLabel: {
    fontFamily: 'Poppins-Medium',
    fontSize: 13,
    color: '#9890B8',
  },
  cardValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  cardValue: {
    fontFamily: 'Poppins-Bold',
    fontSize: 22,
    color: '#1A1A2E',
  },
  cardTarget: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: '#9890B8',
    marginLeft: 4,
  },

  activityTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 18,
    color: '#1A1A2E',
    marginBottom: 16,
  },
  chartWrap: {
    flexDirection: 'row',
    backgroundColor: '#FAFAFD',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F0EFF5',
  },
  yAxis: {
    justifyContent: 'space-between',
    paddingBottom: 24,
    marginRight: 10,
  },
  yLabel: {
    fontFamily: 'Poppins-Regular',
    fontSize: 10,
    color: '#C0BDCC',
  },
  barsArea: {
    flex: 1,
    height: BAR_HEIGHT + 30,
    justifyContent: 'flex-end',
  },
  barColumns: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: BAR_HEIGHT + 24,
  },
  barCol: {
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
  },
  barTrack: {
    width: 16,
    height: BAR_HEIGHT,
    backgroundColor: '#EAE6FF',
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    marginBottom: 6,
  },
  barFill: {
    width: '100%',
    backgroundColor: '#6C3AE0',
    borderRadius: 8,
  },
  barXLabel: {
    fontFamily: 'Poppins-Medium',
    fontSize: 11,
    color: '#9890B8',
  },
});
