import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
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
  return (
    <View style={ring.container}>
      <View style={ring.track} />
      <View style={[ring.fill, {
        borderTopColor:    '#6C3AE0',
        borderRightColor:  pct > 25 ? '#6C3AE0' : '#EAE6FF',
        borderBottomColor: pct > 50 ? '#6C3AE0' : '#EAE6FF',
        borderLeftColor:   pct > 75 ? '#6C3AE0' : '#EAE6FF',
      }]} />
      <View style={ring.inner}>
        <Text style={ring.pctText}>{pct}%</Text>
        <Text style={ring.pctLabel}>Daily Goal</Text>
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
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#6C3AE0']} tintColor="#6C3AE0" />}
      >

        {/* ── GREETING ROW ── */}
        <View style={styles.greetingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>{getGreeting()}, {firstName}! 👋</Text>
            <Text style={styles.subGreeting}>Ready to make today amazing?</Text>
          </View>
          <TouchableOpacity
            style={styles.profileBtn}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Notifications')}
          >
            <Ionicons name="notifications" size={22} color="#FFFFFF" />
            <View style={styles.notifDot} />
          </TouchableOpacity>
        </View>

        {/* ── LIVE MONITORING INDICATOR CARD (Layer 1) ── */}
        <View style={styles.monitorCard}>
          <View style={styles.monitorHeader}>
            <View style={styles.monitorStatusBadge}>
              <View style={[styles.pulseDot, { backgroundColor: isLimitReached ? '#EF4444' : isMoving ? '#10B981' : '#6C3AE0' }]} />
              <Text style={styles.monitorStatusText}>
                {isLimitReached
                  ? 'BREAK DUE NOW'
                  : isMoving
                  ? 'MOVEMENT DETECTED'
                  : isDeskInactive
                  ? 'LAPTOP / DESK INACTIVE'
                  : 'SITTING MONITORED'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Settings')} style={styles.limitPill} activeOpacity={0.7}>
              <Ionicons name="timer-outline" size={13} color="#6C3AE0" />
              <Text style={styles.limitPillText}>{limitMin}m limit</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.monitorBody}>
            <View style={{ flex: 1 }}>
              <Text style={styles.monitorTitle}>
                {isLimitReached
                  ? 'Time for a 2-min break! ⏰'
                  : isMoving
                  ? 'Great job keeping active! 🚶'
                  : isDeskInactive
                  ? 'Working at your desk'
                  : 'Seated posture detected'}
              </Text>
              <Text style={styles.monitorSub}>
                {isLimitReached
                  ? 'Reached configured sitting limit'
                  : isMoving
                  ? 'Continuous movement resets your timer'
                  : `${remainingMin} mins remaining until next break`}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.monitorActionBtn, { backgroundColor: isLimitReached ? '#EF4444' : '#6C3AE0' }]}
              onPress={() => navigation.navigate('ActivityBreak', { type: nextExercise.id })}
              activeOpacity={0.85}
            >
              <Text style={styles.monitorActionText}>{isLimitReached ? 'Take Break' : 'Quick Break'}</Text>
            </TouchableOpacity>
          </View>

          {/* Progress bar toward sedentary limit */}
          <View style={styles.monitorProgressBg}>
            <View
              style={[
                styles.monitorProgressFill,
                {
                  width: `${sedentaryProgressPct}%`,
                  backgroundColor: isLimitReached ? '#EF4444' : isMoving ? '#10B981' : '#6C3AE0',
                },
              ]}
            />
          </View>

          <View style={styles.monitorFooter}>
            <Text style={styles.monitorFootnote}>
              {sittingMin}m of {limitMin}m sedentary
            </Text>
            <Text style={styles.monitorFootnote}>
              10 Hz Live Sensor Analysis
            </Text>
          </View>
        </View>

        {/* ── TODAY'S PROGRESS CARD ── */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Today's Progress</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Stats')}>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.encouragementBox, { backgroundColor: '#F5F3FF' }]}>
            <Text style={styles.encouragementText}>{encouragement}</Text>
          </View>

          <View style={styles.progressRow}>
            <CircularProgress pct={progressPct} />

            <View style={styles.metricsCol}>
              {/* Breaks */}
              <View style={styles.metricRow}>
                <View style={[styles.metricIcon, { backgroundColor: '#E6F8F3' }]}>
                  <MaterialCommunityIcons name="run-fast" size={14} color="#00C897" />
                </View>
                <Text style={styles.metricLabel}>Breaks</Text>
                <Text style={styles.metricVal}>{breaks}/{breaksGoal}</Text>
              </View>

              {/* Steps */}
              <View style={styles.metricRow}>
                <View style={[styles.metricIcon, { backgroundColor: '#FFF6E5' }]}>
                  <MaterialCommunityIcons name="shoe-sneaker" size={14} color="#F59E0B" />
                </View>
                <Text style={styles.metricLabel}>Steps</Text>
                <Text style={styles.metricVal}>{steps.toLocaleString()}/{stepsGoal.toLocaleString()}</Text>
              </View>

              {/* Active Time */}
              <View style={styles.metricRow}>
                <View style={[styles.metricIcon, { backgroundColor: '#EAE6FF' }]}>
                  <Ionicons name="time-outline" size={14} color="#6C3AE0" />
                </View>
                <Text style={styles.metricLabel}>Active Time</Text>
                <Text style={styles.metricVal}>{active}/{activeGoal} mins</Text>
              </View>
            </View>
          </View>
        </View>

        {/* ── STREAK + POINTS ── */}
        <View style={styles.twoCol}>
          {/* Streak */}
          <TouchableOpacity style={styles.halfCard} activeOpacity={0.85} onPress={() => navigation.navigate('Stats')}>
            <Text style={styles.halfLabel}>Current Streak</Text>
            <View style={styles.halfValueRow}>
              <FireIcon size={26} />
              <Text style={[styles.halfValue, { marginLeft: 8 }]}>{streak}</Text>
              <Text style={styles.halfSub}> days</Text>
            </View>
          </TouchableOpacity>

          {/* Points */}
          <TouchableOpacity style={styles.halfCard} activeOpacity={0.85} onPress={() => navigation.navigate('Leaderboard')}>
            <Text style={styles.halfLabel}>Points</Text>
            <View style={styles.halfValueRow}>
              <Text style={styles.halfValue}>{points}</Text>
              <View style={{ marginLeft: 8 }}>
                <CoinIcon size={26} />
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* ── NEXT UP ── */}
        <Text style={styles.sectionTitle}>Next Up</Text>
        <TouchableOpacity
          style={styles.card}
          activeOpacity={0.88}
          onPress={() => navigation.navigate('ActivityBreak', { type: nextUp.type })}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={styles.nextIcon}>
              <MaterialCommunityIcons name={nextUp.icon} size={26} color={nextUp.iconColor} />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.nextTitle}>{nextUp.title}</Text>
              <Text style={styles.nextSub}>{nextUp.duration}</Text>
            </View>

            <View style={styles.startBtn}>
              <Text style={styles.startBtnText}>Start</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* ── UP NEXT EXERCISES GRID ── */}
        <Text style={styles.sectionTitle}>Up Next Exercises</Text>
        <View style={styles.upNextGrid}>
          {[0, 1, 2, 3].map(offset => {
            const ex = EXERCISES[(breaks + offset) % EXERCISES.length];
            return (
              <TouchableOpacity
                key={ex.id}
                style={styles.upNextCard}
                activeOpacity={0.85}
                onPress={() => navigation.navigate('ActivityBreak', { type: ex.id })}
              >
                <View style={styles.upNextImgWrap}>
                  <Image
                    source={getExercisePhoto(ex.id)}
                    style={styles.upNextImg}
                    resizeMode="cover"
                  />
                </View>
                <Text style={styles.upNextTitle} numberOfLines={1}>
                  {ex.title}
                </Text>
                <Text style={styles.upNextMeta} numberOfLines={1}>
                  {ex.durationDisplay} • +{ex.points} pts
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ── QUICK ACTIONS ── */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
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
                <View style={[styles.quickIconBox, { backgroundColor: action.bgColor }]}>
                  <IconComp size={32} />
                </View>
                <Text style={styles.quickLabel}>{action.label}</Text>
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
