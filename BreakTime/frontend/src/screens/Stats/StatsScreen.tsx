import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { statsApi } from '../../services/api';
import { useActivityStore } from '../../store/activityStore';
import { sensorService } from '../../services/sensorService';
import { useTheme } from '../../theme/useTheme';
import {
  StepsIcon,
  TimerIcon,
  BreaksIcon,
  CaloriesIcon,
} from '../../components/icons/ActivityIcons';

const { width } = Dimensions.get('window');

type TabType = 'day' | 'week' | 'month';

const BAR_HEIGHT = 150;

export default function StatsScreen() {
  const { colors, isDarkMode } = useTheme();
  const [tab, setTab] = useState<TabType>('week');
  const { todayStats } = useActivityStore();

  const TABS: { key: TabType; label: string }[] = [
    { key: 'day', label: 'Day' },
    { key: 'week', label: 'Week' },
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

  // Compute realistic metrics (combining serverStats + live todayStats/pedometer)
  const liveSteps = Math.max(todayStats.stepsWalked ?? 0, sensorService.getStatus().steps);
  const overview = useMemo(() => {
    const s = serverStats?.overview;

    const stepsVal = s ? Math.max(s.totalSteps ?? 0, liveSteps) : liveSteps;
    const activeVal = s ? Math.max(s.totalActiveMinutes ?? 0, todayStats.activeMinutes) : todayStats.activeMinutes;
    const breaksVal = s ? Math.max(s.totalBreaks ?? 0, todayStats.breaksTaken) : todayStats.breaksTaken;
    const calVal = s
      ? Math.max(s.totalCalories ?? 0, Math.round(stepsVal * 0.04 + activeVal * 4))
      : Math.round(stepsVal * 0.04 + activeVal * 4);

    const stepGoal = tab === 'day' ? 2000 : tab === 'week' ? 14000 : 60000;
    const activeGoal = tab === 'day' ? 15 : tab === 'week' ? 105 : 450;
    const breakGoal = tab === 'day' ? 3 : tab === 'week' ? 21 : 90;
    const calGoal = tab === 'day' ? 140 : tab === 'week' ? 980 : 4200;

    const stepsRatio = Math.min(1, Math.max(0, stepsVal / stepGoal));
    const activeRatio = Math.min(1, Math.max(0, activeVal / activeGoal));
    const breaksRatio = Math.min(1, Math.max(0, breaksVal / breakGoal));
    const caloriesRatio = Math.min(1, Math.max(0, calVal / calGoal));

    const goalCompletion = Math.round(((stepsRatio + activeRatio + breaksRatio) / 3) * 100);

    return {
      steps: stepsVal.toLocaleString(),
      stepsTarget: `/${stepGoal.toLocaleString()}`,
      stepsRatio,
      activeTime: String(activeVal),
      activeTarget: `/${activeGoal} mins`,
      activeRatio,
      breaks: String(breaksVal),
      breaksTarget: `/${breakGoal}`,
      breaksRatio,
      calories: String(calVal),
      caloriesTarget: `/${calGoal} kcal`,
      caloriesRatio,
      goalCompletion,
    };
  }, [serverStats, tab, todayStats, liveSteps]);

  // Real-life bar chart bars (uses server chart if available, otherwise maps real todayStats/liveSteps to current time/day/week)
  const bars = useMemo(() => {
    const chartData: Array<{ label: string; value: number }> | undefined = serverStats?.chart;
    if (Array.isArray(chartData) && chartData.length > 0) {
      const maxVal = Math.max(1, ...chartData.map((c) => c.value));
      return chartData.map((c, idx) => ({
        label: c.label,
        value: Math.min(1, Math.max(0.06, c.value / maxVal)),
        isActive: idx === chartData.length - 1,
      }));
    }

    const todayRatio = Math.min(1, Math.max(0.08, (todayStats.breaksTaken / 3) * 0.6 + (liveSteps / 2000) * 0.4));

    if (tab === 'day') {
      const hour = new Date().getHours();
      const buckets = [
        { label: '6am', minH: 6, maxH: 9 },
        { label: '9am', minH: 9, maxH: 12 },
        { label: '12pm', minH: 12, maxH: 15 },
        { label: '3pm', minH: 15, maxH: 18 },
        { label: '6pm', minH: 18, maxH: 21 },
        { label: '9pm', minH: 21, maxH: 24 },
      ];
      return buckets.map((b) => {
        const isCurrent = hour >= b.minH && hour < b.maxH;
        return {
          label: b.label,
          value: isCurrent ? todayRatio : 0.06,
          isActive: isCurrent,
        };
      });
    }
    if (tab === 'week') {
      const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
      const todayIdx = (new Date().getDay() + 6) % 7;
      return days.map((d, i) => ({
        label: d,
        value: i === todayIdx ? todayRatio : 0.06,
        isActive: i === todayIdx,
      }));
    }
    const weekIdx = Math.min(3, Math.floor((new Date().getDate() - 1) / 7));
    return ['W1', 'W2', 'W3', 'W4'].map((w, i) => ({
      label: w,
      value: i === weekIdx ? todayRatio : 0.06,
      isActive: i === weekIdx,
    }));
  }, [serverStats, tab, todayStats.breaksTaken, liveSteps]);

  const statCards = [
    {
      key: 'steps',
      label: 'Steps',
      value: overview.steps,
      target: overview.stepsTarget,
      ratio: overview.stepsRatio,
      accent: colors.primary,
      iconBg: isDarkMode ? 'rgba(108, 58, 224, 0.18)' : '#EAE6FF',
      icon: <StepsIcon size={20} />,
    },
    {
      key: 'active',
      label: 'Active Time',
      value: overview.activeTime,
      target: overview.activeTarget,
      ratio: overview.activeRatio,
      accent: '#8B5CF6',
      iconBg: isDarkMode ? 'rgba(139, 92, 246, 0.18)' : '#F5F3FF',
      icon: <TimerIcon size={20} />,
    },
    {
      key: 'breaks',
      label: 'Breaks',
      value: overview.breaks,
      target: overview.breaksTarget,
      ratio: overview.breaksRatio,
      accent: '#00C897',
      iconBg: isDarkMode ? 'rgba(0, 200, 151, 0.18)' : '#E6F8F3',
      icon: <BreaksIcon size={20} />,
    },
    {
      key: 'calories',
      label: 'Calories',
      value: overview.calories,
      target: overview.caloriesTarget,
      ratio: overview.caloriesRatio,
      accent: '#F59E0B',
      iconBg: isDarkMode ? 'rgba(245, 158, 11, 0.18)' : '#FFF6E5',
      icon: <CaloriesIcon size={20} />,
    },
  ];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              refetch();
            }}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {/* ── HEADER ── */}
        <View style={styles.headerRow}>
          <Text style={[styles.screenTitle, { color: colors.textPrimary }]}>Analytics</Text>
          {isLoading && <ActivityIndicator size="small" color={colors.primary} />}
        </View>

        {/* ── SEGMENTED PILL SWITCHER ── */}
        <View style={[styles.segmentedWrap, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                style={[
                  styles.segmentPill,
                  active && { backgroundColor: colors.primary },
                ]}
                activeOpacity={0.85}
                onPress={() => setTab(t.key)}
              >
                <Text
                  style={[
                    styles.segmentLabel,
                    { color: colors.textSecondary },
                    active && styles.segmentLabelActive,
                  ]}
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ── HERO SUMMARY CARD ── */}
        <View style={[styles.heroCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.heroTopRow}>
            <View>
              <Text style={[styles.heroEyebrow, { color: colors.textSecondary }]}>
                {dateRangeStr}
              </Text>
              <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>
                {overview.activeTime} <Text style={[styles.heroUnit, { color: colors.textSecondary }]}>active mins</Text>
              </Text>
            </View>
            <View style={[styles.goalBadge, { backgroundColor: isDarkMode ? 'rgba(108, 58, 224, 0.2)' : '#EAE6FF' }]}>
              <Text style={[styles.goalBadgeText, { color: colors.primary }]}>
                {overview.goalCompletion}% Goal
              </Text>
            </View>
          </View>

          <View style={[styles.heroProgressTrack, { backgroundColor: colors.border }]}>
            <View
              style={[
                styles.heroProgressFill,
                {
                  width: `${Math.min(100, Math.max(4, overview.goalCompletion))}%`,
                  backgroundColor: colors.primary,
                },
              ]}
            />
          </View>
        </View>

        {/* ── 2×2 STATS GRID ── */}
        <View style={styles.grid}>
          {statCards.map((card) => (
            <View
              key={card.key}
              style={[styles.gridCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={styles.cardIconRow}>
                <View style={[styles.cardIconBg, { backgroundColor: card.iconBg }]}>
                  {card.icon}
                </View>
                <Text style={[styles.cardLabel, { color: colors.textSecondary }]}>
                  {card.label}
                </Text>
              </View>

              <View style={styles.cardValueRow}>
                <Text style={[styles.cardValue, { color: colors.textPrimary }]}>
                  {card.value}
                </Text>
                <Text style={[styles.cardTarget, { color: colors.textSecondary }]} numberOfLines={1}>
                  {card.target}
                </Text>
              </View>

              <View style={[styles.miniProgressTrack, { backgroundColor: colors.border }]}>
                <View
                  style={[
                    styles.miniProgressFill,
                    {
                      width: `${Math.min(100, Math.max(4, Math.round(card.ratio * 100)))}%`,
                      backgroundColor: card.accent,
                    },
                  ]}
                />
              </View>
            </View>
          ))}
        </View>

        {/* ── MODERN BAR CHART CARD ── */}
        <View style={[styles.chartCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.chartHeader}>
            <Text style={[styles.chartTitle, { color: colors.textPrimary }]}>Activity Trend</Text>
            <Text style={[styles.chartSubtitle, { color: colors.textSecondary }]}>
              {tab === 'day' ? 'Hourly' : tab === 'week' ? 'Daily' : 'Weekly'}
            </Text>
          </View>

          <View style={styles.chartBody}>
            {/* Y-axis labels */}
            <View style={styles.yAxis}>
              {['100%', '75%', '50%', '25%', '0%'].map((l) => (
                <Text key={l} style={[styles.yLabel, { color: colors.textSecondary }]}>
                  {l}
                </Text>
              ))}
            </View>

            {/* Grid lines + Bars */}
            <View style={styles.barsArea}>
              <View style={styles.gridLines} pointerEvents="none">
                {[0, 1, 2, 3, 4].map((idx) => (
                  <View
                    key={idx}
                    style={[styles.gridLine, { backgroundColor: colors.border }]}
                  />
                ))}
              </View>

              <View style={styles.barColumns}>
                {bars.map((bar, idx) => (
                  <View key={idx} style={styles.barCol}>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            height: `${bar.value * 100}%`,
                            backgroundColor: bar.isActive ? colors.primary : colors.border,
                          },
                        ]}
                      />
                    </View>
                    <Text
                      style={[
                        styles.barXLabel,
                        { color: bar.isActive ? colors.textPrimary : colors.textSecondary },
                        bar.isActive && styles.barXLabelActive,
                      ]}
                    >
                      {bar.label}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 120,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  screenTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 24,
  },

  segmentedWrap: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 18,
  },
  segmentPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentLabel: {
    fontFamily: 'Poppins-Medium',
    fontSize: 13,
  },
  segmentLabelActive: {
    fontFamily: 'Poppins-Bold',
    color: '#FFFFFF',
  },

  heroCard: {
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    marginBottom: 18,
    shadowColor: '#1A1A2E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  heroEyebrow: {
    fontFamily: 'Poppins-Medium',
    fontSize: 12,
    marginBottom: 4,
  },
  heroTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 26,
    lineHeight: 32,
  },
  heroUnit: {
    fontFamily: 'Poppins-Regular',
    fontSize: 14,
  },
  goalBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  goalBadgeText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 12,
  },
  heroProgressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  heroProgressFill: {
    height: '100%',
    borderRadius: 4,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  gridCard: {
    width: (width - 52) / 2,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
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
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  cardLabel: {
    fontFamily: 'Poppins-Medium',
    fontSize: 12,
  },
  cardValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 10,
  },
  cardValue: {
    fontFamily: 'Poppins-Bold',
    fontSize: 21,
  },
  cardTarget: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11,
    marginLeft: 4,
    flexShrink: 1,
  },
  miniProgressTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  miniProgressFill: {
    height: '100%',
    borderRadius: 3,
  },

  chartCard: {
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    shadowColor: '#1A1A2E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  chartTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 16,
  },
  chartSubtitle: {
    fontFamily: 'Poppins-Medium',
    fontSize: 12,
  },
  chartBody: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  yAxis: {
    height: BAR_HEIGHT,
    justifyContent: 'space-between',
    marginRight: 10,
    marginBottom: 24,
  },
  yLabel: {
    fontFamily: 'Poppins-Regular',
    fontSize: 10,
  },
  barsArea: {
    flex: 1,
    height: BAR_HEIGHT + 24,
    position: 'relative',
  },
  gridLines: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: BAR_HEIGHT,
    justifyContent: 'space-between',
  },
  gridLine: {
    height: 1,
    width: '100%',
    opacity: 0.55,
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
    width: 18,
    height: BAR_HEIGHT,
    justifyContent: 'flex-end',
    marginBottom: 6,
  },
  barFill: {
    width: '100%',
    borderRadius: 9,
  },
  barXLabel: {
    fontFamily: 'Poppins-Medium',
    fontSize: 11,
    height: 18,
  },
  barXLabelActive: {
    fontFamily: 'Poppins-Bold',
  },
});
