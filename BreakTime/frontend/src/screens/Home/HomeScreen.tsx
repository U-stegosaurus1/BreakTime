import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  RefreshControl,
  Image,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { useActivityStore } from '../../store/activityStore';
import {
  WalkIcon,
  StretchIcon,
  StatsIcon,
  WaterIcon,
  FireIcon,
  CoinIcon,
} from '../../components/icons/ActivityIcons';
import { EXERCISES } from '../../constants/exercises';
import { getExercisePhoto } from '../../constants/exercisePhotos';
import { sedentaryEngine, type SedentaryState } from '../../services/sedentaryEngine';
import { sensorService } from '../../services/sensorService';
import { useTheme } from '../../theme/useTheme';

const { width } = Dimensions.get('window');

// ─── Quick Actions data ────────────────────────────────────────────────────────
const QUICK_ACTIONS = [
  { icon: WalkIcon,    label: 'Walk',    type: 'steps',   bgColor: '#E6F8F3' },
  { icon: StretchIcon, label: 'Stretch', type: 'stretch', bgColor: '#F5F3FF' },
  { icon: StatsIcon,   label: 'Stats',   route: 'Stats',  bgColor: '#EAE6FF' },
  { icon: WaterIcon,   label: 'Water',   type: 'water',   bgColor: '#EBF4FF' },
];

// ─── Greeting helper ──────────────────────────────────────────────────────────
function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

// ─── Animated circular progress (CSS border-trick) ───────────────────────────
function CircularProgress({ pct }: { pct: number }) {
  const { colors, isDarkMode } = useTheme();
  const trackColor = isDarkMode ? 'rgba(139, 92, 246, 0.22)' : '#EAE6FF';
  return (
    <View style={ring.container}>
      <View style={[ring.track, { borderColor: trackColor }]} />
      <View style={[ring.fill, {
        borderTopColor:    colors.primary,
        borderRightColor:  pct > 25 ? colors.primary : trackColor,
        borderBottomColor: pct > 50 ? colors.primary : trackColor,
        borderLeftColor:   pct > 75 ? colors.primary : trackColor,
      }]} />
      <View style={ring.inner}>
        <Text style={[ring.pctText, { color: colors.textPrimary }]}>{pct}%</Text>
        <Text style={[ring.pctLabel, { color: colors.textSecondary }]}>Daily Goal</Text>
      </View>
    </View>
  );
}

const ring = StyleSheet.create({
  container: { width: 100, height: 100, alignItems: 'center', justifyContent: 'center' },
  track:     { position: 'absolute', width: 100, height: 100, borderRadius: 50, borderWidth: 10, borderColor: '#EAE6FF' },
  fill:      { position: 'absolute', width: 100, height: 100, borderRadius: 50, borderWidth: 10, transform: [{ rotate: '-45deg' }] },
  inner:     { alignItems: 'center' },
  pctText:   { fontFamily: 'Poppins-Bold',    fontSize: 20, color: '#1A1A2E' },
  pctLabel:  { fontFamily: 'Poppins-Regular', fontSize: 9,  color: '#9890B8', marginTop: -2 },
});

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const { colors, isDarkMode } = useTheme();
  const navigation = useNavigation<any>();
  const { user } = useAuthStore();
  const { goals, todayStats, isLoading, fetchDashboardData } = useActivityStore();
  const [refreshing, setRefreshing] = useState(false);
  const [sedentaryState, setSedentaryState] = useState<SedentaryState>(() => sedentaryEngine.getState());
  const [liveSteps, setLiveSteps] = useState<number>(() => sensorService.getStatus().steps);

  useEffect(() => {
    const unsubscribe = sedentaryEngine.subscribe((state) => {
      setSedentaryState(state);
    });
    const stepTimer = setInterval(() => {
      const currentSteps = sensorService.getStatus().steps;
      setLiveSteps((prev) => (prev !== currentSteps ? currentSteps : prev));
    }, 3000);
    return () => {
      unsubscribe();
      clearInterval(stepTimer);
    };
  }, []);

  const sittingMin = Math.floor(sedentaryState.accumulatedSittingSeconds / 60);
  const limitMin = sedentaryState.sedentaryLimitMinutes;
  const remainingMin = Math.max(0, limitMin - sittingMin);
  const sedentaryProgressPct = Math.min(100, Math.round((sittingMin / limitMin) * 100));

  const isLimitReached = sedentaryState.status === 'limit_reached' || sittingMin >= limitMin;
  const isMoving = sedentaryState.status === 'moving';
  const isDeskInactive = sedentaryState.isStationaryOnSurface || sedentaryState.status === 'uncertain';

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
    }, [fetchDashboardData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  };

  const firstName = user?.fullName?.split(' ')[0] || 'Alex';

  const breaksGoal  = goals.find(g => g.type === 'breaks')?.targetValue         ?? 3;
  const stepsGoal   = goals.find(g => g.type === 'steps')?.targetValue          ?? 3000;
  const activeGoal  = goals.find(g => g.type === 'active_minutes')?.targetValue ?? 15;

  const breaks  = todayStats.breaksTaken   ?? 0;
  const steps   = Math.max(todayStats.stepsWalked ?? 0, liveSteps);
  const active  = todayStats.activeMinutes ?? 0;
  const streak  = user?.currentStreak      ?? 0;
  const points  = user?.totalPoints        ?? 0;

  const progressPct = useMemo(() => {
    const bp = breaksGoal > 0 ? Math.min(breaks / breaksGoal, 1) : 0;
    const sp = stepsGoal > 0 ? Math.min(steps  / stepsGoal,  1) : 0;
    const ap = activeGoal > 0 ? Math.min(active / activeGoal,  1) : 0;
    return Math.round(((bp + sp + ap) / 3) * 100);
  }, [breaks, steps, active, breaksGoal, stepsGoal, activeGoal]);

  const nextExercise = EXERCISES[breaks % EXERCISES.length] || EXERCISES[0];
  const nextUp = {
    title: nextExercise.title,
    duration: nextExercise.recommendedDuration || nextExercise.durationDisplay,
    icon: (nextExercise.icon || 'yoga') as any,
    type: nextExercise.id,
    iconColor: nextExercise.color || '#6C3AE0',
  };
  const encouragement = points >= 1000
    ? 'You are crushing your momentum. Keep the streak alive!'
    : points >= 500
      ? 'Nice work — a few more breaks will unlock your next badge.'
      : 'Every small break counts. Keep moving for your next reward.';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />}
      >

        {/* ── GREETING ROW ── */}
        <View style={styles.greetingRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.greeting, { color: colors.textPrimary }]}>{getGreeting()}, {firstName}! 👋</Text>
            <Text style={[styles.subGreeting, { color: colors.textSecondary }]}>Ready to make today amazing?</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <TouchableOpacity
              style={[styles.profileBtn, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }]}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('Notifications')}
            >
              <Ionicons name="notifications-outline" size={20} color={colors.textPrimary} />
              <View style={[styles.notifDot, { borderColor: colors.background }]} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.profileBtn, { backgroundColor: colors.primary }]}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('Profile')}
            >
              {user?.avatarUrl ? (
                <Image
                  source={{ uri: user.avatarUrl }}
                  style={{ width: 40, height: 40, borderRadius: 20 }}
                />
              ) : (
                <Text style={{ fontFamily: 'Poppins-Bold', fontSize: 13, color: '#FFFFFF' }}>
                  {(user?.fullName || 'A').split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase()}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* ── LIVE MONITORING INDICATOR CARD (Layer 1) ── */}
        <View style={[styles.monitorCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.monitorHeader}>
            <View style={[styles.monitorStatusBadge, { backgroundColor: isDarkMode ? 'rgba(139, 92, 246, 0.16)' : '#F5F3FF' }]}>
              <View style={[styles.pulseDot, { backgroundColor: isLimitReached ? '#EF4444' : isMoving ? '#10B981' : colors.primary }]} />
              <Text style={[styles.monitorStatusText, { color: colors.primary }]}>
                {isLimitReached
                  ? 'BREAK DUE NOW'
                  : isMoving
                  ? 'MOVEMENT DETECTED'
                  : isDeskInactive
                  ? 'LAPTOP / DESK INACTIVE'
                  : 'SITTING MONITORED'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Settings')} style={[styles.limitPill, { backgroundColor: isDarkMode ? 'rgba(139, 92, 246, 0.16)' : '#FAF9FF', borderColor: colors.border }]} activeOpacity={0.7}>
              <Ionicons name="timer-outline" size={13} color={colors.primary} />
              <Text style={[styles.limitPillText, { color: colors.primary }]}>{limitMin}m limit</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.monitorBody}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.monitorTitle, { color: colors.textPrimary }]}>
                {isLimitReached
                  ? 'Time for a 2-min break! ⏰'
                  : isMoving
                  ? 'Great job keeping active! 🚶'
                  : isDeskInactive
                  ? 'Working at your desk'
                  : 'Seated posture detected'}
              </Text>
              <Text style={[styles.monitorSub, { color: colors.textSecondary }]}>
                {isLimitReached
                  ? 'Reached configured sitting limit'
                  : isMoving
                  ? 'Continuous movement resets your timer'
                  : `${remainingMin} mins remaining until next break`}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.monitorActionBtn, { backgroundColor: isLimitReached ? '#EF4444' : colors.primary }]}
              onPress={() => navigation.navigate('ActivityBreak', { type: nextExercise.id })}
              activeOpacity={0.85}
            >
              <Text style={styles.monitorActionText}>{isLimitReached ? 'Take Break' : 'Quick Break'}</Text>
            </TouchableOpacity>
          </View>

          {/* Progress bar toward sedentary limit */}
          <View style={[styles.monitorProgressBg, { backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : '#F3F4F6' }]}>
            <View
              style={[
                styles.monitorProgressFill,
                {
                  width: `${sedentaryProgressPct}%`,
                  backgroundColor: isLimitReached ? '#EF4444' : isMoving ? '#10B981' : colors.primary,
                },
              ]}
            />
          </View>

          <View style={styles.monitorFooter}>
            <Text style={[styles.monitorFootnote, { color: colors.textSecondary }]}>
              {sittingMin}m of {limitMin}m sedentary
            </Text>
            <Text style={[styles.monitorFootnote, { color: colors.textSecondary }]}>
              10 Hz Live Sensor Analysis
            </Text>
          </View>
        </View>

        {/* ── TODAY'S PROGRESS CARD ── */}
        <TouchableOpacity
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
          activeOpacity={0.88}
          onPress={() => navigation.navigate('Stats')}
        >
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Today's Progress</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Stats')}>
              <Text style={[styles.viewAllText, { color: colors.primary }]}>View All</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.encouragementBox, { backgroundColor: isDarkMode ? 'rgba(139, 92, 246, 0.16)' : '#F5F3FF' }]}>
            <Text style={[styles.encouragementText, { color: colors.textPrimary }]}>{encouragement}</Text>
          </View>

          <View style={styles.progressRow}>
            <CircularProgress pct={progressPct} />

            <View style={styles.metricsCol}>
              {/* Breaks */}
              <View style={styles.metricRow}>
                <View style={[styles.metricIcon, { backgroundColor: isDarkMode ? 'rgba(0, 200, 151, 0.16)' : '#E6F8F3' }]}>
                  <MaterialCommunityIcons name="run-fast" size={14} color="#00C897" />
                </View>
                <Text style={[styles.metricLabel, { color: colors.textPrimary }]}>Breaks</Text>
                <Text style={[styles.metricVal, { color: colors.textSecondary }]}>{breaks}/{breaksGoal}</Text>
              </View>

              {/* Steps */}
              <View style={styles.metricRow}>
                <View style={[styles.metricIcon, { backgroundColor: isDarkMode ? 'rgba(245, 158, 11, 0.16)' : '#FFF6E5' }]}>
                  <MaterialCommunityIcons name="shoe-sneaker" size={14} color="#F59E0B" />
                </View>
                <Text style={[styles.metricLabel, { color: colors.textPrimary }]}>Steps</Text>
                <Text style={[styles.metricVal, { color: colors.textSecondary }]}>{steps.toLocaleString()}/{stepsGoal.toLocaleString()}</Text>
              </View>

              {/* Active Time */}
              <View style={styles.metricRow}>
                <View style={[styles.metricIcon, { backgroundColor: isDarkMode ? 'rgba(139, 92, 246, 0.16)' : '#EAE6FF' }]}>
                  <Ionicons name="time-outline" size={14} color={colors.primary} />
                </View>
                <Text style={[styles.metricLabel, { color: colors.textPrimary }]}>Active Time</Text>
                <Text style={[styles.metricVal, { color: colors.textSecondary }]}>{active}/{activeGoal} mins</Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>

        {/* ── STREAK + POINTS ── */}
        <View style={styles.twoCol}>
          {/* Streak */}
          <TouchableOpacity style={[styles.halfCard, { backgroundColor: colors.surface, borderColor: colors.border }]} activeOpacity={0.85} onPress={() => navigation.navigate('Stats')}>
            <Text style={[styles.halfLabel, { color: colors.textPrimary }]}>Current Streak</Text>
            <View style={styles.halfValueRow}>
              <FireIcon size={26} />
              <Text style={[styles.halfValue, { color: colors.textPrimary, marginLeft: 8 }]}>{streak}</Text>
              <Text style={[styles.halfSub, { color: colors.textSecondary }]}> days</Text>
            </View>
          </TouchableOpacity>

          {/* Points */}
          <TouchableOpacity style={[styles.halfCard, { backgroundColor: colors.surface, borderColor: colors.border }]} activeOpacity={0.85} onPress={() => navigation.navigate('Leaderboard')}>
            <Text style={[styles.halfLabel, { color: colors.textPrimary }]}>Points</Text>
            <View style={styles.halfValueRow}>
              <Text style={[styles.halfValue, { color: colors.textPrimary }]}>{points}</Text>
              <View style={{ marginLeft: 8 }}>
                <CoinIcon size={26} />
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* ── NEXT UP ── */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Next Up</Text>
        <TouchableOpacity
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
          activeOpacity={0.88}
          onPress={() => navigation.navigate('ActivityBreak', { type: nextUp.type })}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={[styles.nextIcon, { backgroundColor: isDarkMode ? 'rgba(139, 92, 246, 0.16)' : '#F5F3FF' }]}>
              <MaterialCommunityIcons name={nextUp.icon} size={26} color={nextUp.iconColor} />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={[styles.nextTitle, { color: colors.textPrimary }]}>{nextUp.title}</Text>
              <Text style={[styles.nextSub, { color: colors.textSecondary }]}>{nextUp.duration}</Text>
            </View>

            <View style={[styles.startBtn, { backgroundColor: colors.primary }]}>
              <Text style={styles.startBtnText}>Start</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* ── UP NEXT EXERCISES GRID ── */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Up Next Exercises</Text>
        <View style={styles.upNextGrid}>
          {[0, 1, 2, 3].map(offset => {
            const ex = EXERCISES[(breaks + offset) % EXERCISES.length];
            return (
              <TouchableOpacity
                key={ex.id}
                style={[styles.upNextCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                activeOpacity={0.85}
                onPress={() => navigation.navigate('ActivityBreak', { type: ex.id })}
              >
                <View style={[styles.upNextImgWrap, { backgroundColor: isDarkMode ? 'rgba(139, 92, 246, 0.16)' : '#F4F3FF' }]}>
                  <Image
                    source={getExercisePhoto(ex.id)}
                    style={styles.upNextImg}
                    resizeMode="cover"
                  />
                </View>
                <Text style={[styles.upNextTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                  {ex.title}
                </Text>
                <Text style={[styles.upNextMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                  {ex.durationDisplay} • +{ex.points} pts
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ── QUICK ACTIONS ── */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Quick Actions</Text>
        <View style={styles.quickRow}>
          {QUICK_ACTIONS.map(action => {
            const IconComp = action.icon;
            return (
              <TouchableOpacity
                key={action.label}
                style={styles.quickItem}
                activeOpacity={0.75}
                onPress={() => {
                  if (action.route) navigation.navigate(action.route);
                  else navigation.navigate('ActivityBreak', { type: action.type });
                }}
              >
                <View style={[styles.quickIconBox, { backgroundColor: isDarkMode ? 'rgba(139, 92, 246, 0.16)' : action.bgColor }]}>
                  <IconComp size={32} />
                </View>
                <Text style={[styles.quickLabel, { color: colors.textPrimary }]}>{action.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  content:  { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 120 },

  // Greeting
  greetingRow:  { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 20 },
  greeting:     { fontFamily: 'Poppins-Bold',    fontSize: 22, color: '#1A1A2E', lineHeight: 30, marginBottom: 2 },
  subGreeting:  { fontFamily: 'Poppins-Regular', fontSize: 13, color: '#9890B8' },
  profileBtn:   {
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: '#6C3AE0',
    alignItems: 'center', justifyContent: 'center',
    marginLeft: 12, marginTop: 2,
  },
  notifDot: {
    position: 'absolute', top: 2, right: 0,
    width: 13, height: 13, borderRadius: 7,
    backgroundColor: '#EF4444', borderWidth: 2, borderColor: '#FFFFFF',
  },

  // Card
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#F0EFF5',
    marginBottom: 16,
    shadowColor: '#1A1A2E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 3,
  },
  cardHeader:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  cardTitle:   { fontFamily: 'Poppins-Bold',   fontSize: 16, color: '#1A1A2E' },
  viewAllText: { fontFamily: 'Poppins-Medium', fontSize: 13, color: '#6C3AE0' },
  encouragementBox: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  encouragementText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 12,
    color: '#3D3266',
    lineHeight: 18,
  },

  // Progress
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  metricsCol:  { flex: 1, gap: 12 },
  metricRow:   { flexDirection: 'row', alignItems: 'center', gap: 10 },
  metricIcon:  { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  metricLabel: { flex: 1, fontFamily: 'Poppins-Bold',   fontSize: 13, color: '#1A1A2E' },
  metricVal:   {          fontFamily: 'Poppins-Medium', fontSize: 12, color: '#9890B8' },

  // Streak / Points
  twoCol:       { flexDirection: 'row', gap: 12, marginBottom: 16 },
  halfCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F0EFF5',
    shadowColor: '#1A1A2E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 3,
  },
  halfLabel:    { fontFamily: 'Poppins-Bold',   fontSize: 13, color: '#1A1A2E', marginBottom: 8 },
  halfValueRow: { flexDirection: 'row', alignItems: 'center' },
  halfValue:    { fontFamily: 'Poppins-Bold',   fontSize: 26, color: '#1A1A2E' },
  halfSub:      { fontFamily: 'Poppins-Medium', fontSize: 13, color: '#9890B8', alignSelf: 'flex-end', marginBottom: 3 },

  // Section title
  sectionTitle: { fontFamily: 'Poppins-Bold', fontSize: 16, color: '#1A1A2E', marginBottom: 12 },

  // Next Up
  nextIcon: {
    width: 52, height: 52, borderRadius: 16,
    backgroundColor: '#F5F3FF',
    alignItems: 'center', justifyContent: 'center',
    marginRight: 14,
  },
  nextTitle:    { fontFamily: 'Poppins-Bold',    fontSize: 15, color: '#1A1A2E', marginBottom: 2 },
  nextSub:      { fontFamily: 'Poppins-Regular', fontSize: 13, color: '#9890B8' },
  startBtn:     { backgroundColor: '#6C3AE0', paddingHorizontal: 22, paddingVertical: 10, borderRadius: 12 },
  startBtnText: { fontFamily: 'Poppins-Bold',    fontSize: 14, color: '#FFFFFF' },

  // Quick Actions
  quickRow:     { flexDirection: 'row', justifyContent: 'space-between' },
  quickItem:    { alignItems: 'center', width: (width - 60) / 4 },
  quickIconBox: {
    width: 58,
    height: 58,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  quickLabel:   { fontFamily: 'Poppins-Medium', fontSize: 12, color: '#1A1A2E' },

  // Live Monitoring Indicator (Layer 1)
  monitorCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: '#EAE6FF',
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  monitorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  monitorStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F3FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 6,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  monitorStatusText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 10,
    color: '#6C3AE0',
    letterSpacing: 0.5,
  },
  limitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF9FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EAE6FF',
    gap: 4,
  },
  limitPillText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 11,
    color: '#6C3AE0',
  },
  monitorBody: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 12,
  },
  monitorTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 15,
    color: '#1A1A2E',
    marginBottom: 2,
  },
  monitorSub: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: '#6B7280',
  },
  monitorActionBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  monitorActionText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 12,
    color: '#FFFFFF',
  },
  monitorProgressBg: {
    height: 6,
    backgroundColor: '#F3F4F6',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 6,
  },
  monitorProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  monitorFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  monitorFootnote: {
    fontFamily: 'Poppins-Regular',
    fontSize: 10,
    color: '#9CA3AF',
  },
  upNextGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 20,
  },
  xpCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
  },
  xpTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  xpLevelLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  xpCrownBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  xpLevelText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 13,
  },
  xpValueText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12,
  },
  xpTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    borderRadius: 4,
  },
  upNextCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: '#ECEAF8',
    shadowColor: '#1A1A2E',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  upNextImgWrap: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#F4F3FF',
    marginBottom: 8,
  },
  upNextImg: {
    width: '100%',
    height: '100%',
  },
  upNextTitle: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 13,
    color: '#1A1A2E',
  },
  upNextMeta: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11,
    color: '#8888AA',
    marginTop: 2,
  },
});
