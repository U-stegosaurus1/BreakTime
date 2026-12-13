import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Animated,
  Easing,
  Image,
} from 'react-native';
import ActiveBreakIllustration from '../../components/illustrations/ActiveBreakIllustration';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { useActivityStore } from '../../store/activityStore';
import { activityApi } from '../../services/api';
import { getExerciseById } from '../../constants/exercises';
import { sedentaryEngine } from '../../services/sedentaryEngine';
import ExerciseIllustration from '../../components/ExerciseIllustration';
import { feedbackService } from '../../services/feedbackService';
import { useTheme } from '../../theme/useTheme';

const { width, height } = Dimensions.get('window');

// ── Circular progress ring ─────────────────────────────────────────────────────
function ProgressRing({ done, total }: { done: number; total: number }) {
  const pct = Math.round((done / Math.max(total, 1)) * 100);
  return (
    <View style={ring.wrap}>
      <View style={ring.track} />
      <View style={[ring.fill, {
        borderTopColor:    '#6C3AE0',
        borderRightColor:  pct > 25  ? '#6C3AE0' : '#EAE6FF',
        borderBottomColor: pct > 50  ? '#6C3AE0' : '#EAE6FF',
        borderLeftColor:   pct > 75  ? '#6C3AE0' : '#EAE6FF',
      }]} />
      <View style={ring.inner}>
        <Text style={ring.label}>{done}/{total}</Text>
      </View>
    </View>
  );
}

const ring = StyleSheet.create({
  wrap:  { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  track: { position: 'absolute', width: 52, height: 52, borderRadius: 26, borderWidth: 4, borderColor: '#EAE6FF' },
  fill:  { position: 'absolute', width: 52, height: 52, borderRadius: 26, borderWidth: 4, transform: [{ rotate: '-45deg' }] },
  inner: { alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: 'Poppins-Bold', fontSize: 12, color: '#6C3AE0' },
});

// ── Main screen ────────────────────────────────────────────────────────────────
export default function ActivityBreakScreen() {
  const { colors, isDarkMode } = useTheme();
  const route      = useRoute();
  const navigation = useNavigation<any>();
  const { awardPoints } = useAuthStore();
  const { type }   = (route.params as any) ?? { type: 'standing_stretch' };
  
  const exercise = getExerciseById(type);
  const config = {
    title: exercise.title,
    color: exercise.color,
    bgColor: exercise.bgColor,
    duration: exercise.durationSeconds,
    points: exercise.points,
    emoji: exercise.emoji,
    description: exercise.description,
    instructions: exercise.instructions,
  };

  const totalSteps   = Math.ceil(config.duration / 60);
  const [timeLeft,   setTimeLeft]   = useState(config.duration);
  const [isActive,   setIsActive]   = useState(true);
  const [isFinished, setIsFinished] = useState(false);
  const [rewardMessage, setRewardMessage] = useState('');
  const [badgeMessage, setBadgeMessage] = useState('');
  const [earnedPoints, setEarnedPoints] = useState(config.points);

  // Reset / Restart function
  const resetActivity = (autoStart = true) => {
    feedbackService.medium();
    setTimeLeft(config.duration);
    setIsFinished(false);
    setIsActive(autoStart);
    setRewardMessage('');
    setBadgeMessage('');
    setEarnedPoints(config.points);
    if (autoStart) {
      feedbackService.playChime('start');
    }
  };

  const completeBreak = async (awarded: boolean) => {
    feedbackService.success();
    feedbackService.playChime('complete');
    setIsActive(false);
    setIsFinished(true);
    setTimeLeft(0);

    const pointsToAward = awarded ? config.points : Math.max(5, Math.round(config.points / 3));
    setEarnedPoints(pointsToAward);

    // 1. Award points locally in AuthStore
    awardPoints(pointsToAward, 1);

    // Reset sedentary sitting session
    sedentaryEngine.resetSession('exercise_break_completed');

    // 2. Call backend activityApi.log
    const backendActivityType =
      exercise.id === 'walking' || type === 'steps'
        ? 'steps'
        : exercise.id === 'hydration' || type === 'water'
        ? 'water'
        : 'breaks';

    const value =
      backendActivityType === 'steps' ? 150 : backendActivityType === 'water' ? 250 : 1;
    const unit =
      backendActivityType === 'steps' ? 'steps' : backendActivityType === 'water' ? 'ml' : 'break';
    const durationMin = Math.max(1, Math.round(config.duration / 60));

    // Optimistically record locally so HomeScreen updates immediately (even offline/demo)
    const store = useActivityStore.getState();
    store.recordLocalActivity(backendActivityType, value).catch(() => {});
    if (backendActivityType !== 'water') {
      store.recordLocalActivity('active_minutes', durationMin).catch(() => {});
    }

    try {
      await activityApi.log({
        activityType: backendActivityType,
        value,
        unit,
        durationMinutes: durationMin,
        notes: `${config.title} completed`,
        metadata: {
          category: exercise.id,
          pointsEarned: pointsToAward,
        },
      });

      // 3. Refresh dashboard stats in activityStore
      useActivityStore.getState().fetchDashboardData().catch(() => {});
    } catch (e) {
      console.warn('Failed to log activity to backend:', e);
    }

    if (awarded) {
      setRewardMessage(`Nice job! You earned +${pointsToAward} points.`);
      if (pointsToAward >= 20) {
        setBadgeMessage('Badge unlocked: Momentum Starter 🏅');
      } else {
        setBadgeMessage('Good momentum. Keep your streak alive! 🔥');
      }
    } else {
      setRewardMessage(`Quick reset logged. +${pointsToAward} points earned.`);
      setBadgeMessage('Your streak is still building! 💪');
    }
  };

  // Bounce animation for the illustration
  const bounceAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!isFinished && isActive) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(bounceAnim, { toValue: -12, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(bounceAnim, { toValue: 0,   duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ])
      ).start();
    } else {
      bounceAnim.setValue(0);
    }
  }, [isFinished, isActive]);

  // Pulse animation for countdown timer ring / badge
  const pulseAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (isActive && !isFinished) {
      const pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.08, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1.0, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ])
      );
      pulseLoop.start();
      return () => pulseLoop.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isActive, isFinished]);

  // Countdown timer
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft(t => t - 1), 1000);
    } else if (timeLeft === 0 && !isFinished) {
      completeBreak(true);
    }
    return () => { if (interval) clearInterval(interval); };
  }, [isActive, timeLeft, isFinished]);

  const completedSteps = totalSteps - Math.ceil(timeLeft / 60);
  const displayDone    = isFinished ? totalSteps : completedSteps;
  const progressPct    = Math.min(
    100,
    Math.max(0, Math.round(((config.duration - timeLeft) / Math.max(config.duration, 1)) * 100))
  );

  const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const ss = String(timeLeft % 60).padStart(2, '0');

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

      {/* ── HEADER: back button | title | points pill ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.backBtn, { backgroundColor: colors.surface }]} activeOpacity={0.75}>
          <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>

        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerEmoji}>{config.emoji}</Text>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>{config.title}</Text>
        </View>

        <View style={[styles.pointsHeaderPill, { backgroundColor: isDarkMode ? '#2D2B3F' : '#FEF3C7', borderColor: isDarkMode ? '#4C3D19' : '#FDE68A' }]}>
          <Text style={[styles.pointsHeaderText, { color: isDarkMode ? '#FBBF24' : '#B45309' }]}>⚡ +{config.points} XP</Text>
        </View>
      </View>

      {/* ── EXERCISE MEDIA CARD ── */}
      <View style={styles.illustrationArea}>
        <View
          style={[
            styles.photoCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardTopRow}>
            <Text style={[styles.photoTagText, { color: colors.primary }]} numberOfLines={1}>
              ✨ {exercise.title}
            </Text>
            {exercise.mainBenefit ? (
              <View style={[styles.benefitPill, { backgroundColor: isDarkMode ? '#2D2B3F' : '#EDE9FE' }]}>
                <Text style={[styles.benefitPillText, { color: colors.primary }]} numberOfLines={1}>
                  {exercise.mainBenefit}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.mediaClip}>
            <ExerciseIllustration exerciseId={exercise.id} />
          </View>

          {(exercise.instructions?.length > 0 || exercise.mainBenefit) && (
            <View style={{ paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border, gap: 4 }}>
              {exercise.instructions?.slice(0, 2).map((step: string, idx: number) => (
                <Text key={idx} style={{ fontFamily: 'Poppins-Regular', fontSize: 11, color: colors.textSecondary }} numberOfLines={1}>
                  {idx + 1}. {step}
                </Text>
              ))}
            </View>
          )}
        </View>
      </View>

      {/* ── BOTTOM SECTION: Timer Card & Controls ── */}
      <View style={styles.bottomSection}>
        {isFinished ? (
          /* ── Completed: Celebratory Trophy, Earned XP & Streak Boost ── */
          <View style={styles.completedBox}>
            <View style={[styles.trophyCircle, { backgroundColor: isDarkMode ? '#2D2B3F' : '#FEF3C7', borderColor: isDarkMode ? '#4C3D19' : '#FDE68A' }]}>
              <Ionicons name="trophy" size={34} color="#F59E0B" />
            </View>
            <Text style={[styles.completedTitle, { color: colors.textPrimary }]}>Great Job!</Text>
            <Text style={[styles.completedSub, { color: colors.textSecondary }]}>{rewardMessage || 'You completed this break.'}</Text>

            <View style={styles.earnedSummaryRow}>
              <View style={[styles.earnedChip, { backgroundColor: isDarkMode ? '#2D2B3F' : '#FEF3C7', borderColor: isDarkMode ? '#4C3D19' : '#FDE68A' }]}>
                <Text style={[styles.earnedChipText, { color: isDarkMode ? '#FBBF24' : '#B45309' }]}>⚡ +{earnedPoints} XP</Text>
              </View>
              <View style={[styles.earnedChip, { backgroundColor: isDarkMode ? '#2D2B3F' : '#EDE9FE', borderColor: isDarkMode ? '#3F3B5C' : '#DDD6FE' }]}>
                <Text style={[styles.earnedChipText, { color: colors.primary }]}>⭐ +{earnedPoints} pts</Text>
              </View>
            </View>

            <View style={[styles.streakBoostCard, { backgroundColor: isDarkMode ? '#1F2937' : '#ECFDF5', borderColor: isDarkMode ? '#065F46' : '#A7F3D0' }]}>
              <Ionicons name="flame" size={16} color="#10B981" />
              <Text style={[styles.streakBoostText, { color: isDarkMode ? '#6EE7B7' : '#047857' }]}>
                {badgeMessage || 'Streak Boost Active! Keep your momentum going.'}
              </Text>
            </View>

            <View style={styles.completedActionsRow}>
              <TouchableOpacity
                style={[styles.restartOutlineBtn, { backgroundColor: colors.surface, borderColor: colors.primary }]}
                activeOpacity={0.8}
                onPress={() => resetActivity(true)}
              >
                <Ionicons name="reload" size={18} color={colors.primary} />
                <Text style={[styles.restartOutlineBtnText, { color: colors.primary }]}>Restart</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.homeBtn, { backgroundColor: colors.primary }]}
                activeOpacity={0.85}
                onPress={() => navigation.navigate('Main')}
              >
                <Ionicons name="home" size={18} color="#FFFFFF" />
                <Text style={styles.homeBtnText}>Back to Home</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          /* ── In-progress: Timer Card + 3-Button Controls ── */
          <View style={styles.timerWrapper}>
            <View style={[styles.timerCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={[
                styles.liveCountdownPill,
                {
                  backgroundColor: isActive
                    ? (isDarkMode ? '#1E293B' : '#EDE9FE')
                    : (isDarkMode ? '#2D2B3F' : '#FEF3C7'),
                  borderColor: isActive
                    ? (isDarkMode ? '#334155' : '#DDD6FE')
                    : (isDarkMode ? '#4C3D19' : '#FDE68A'),
                },
              ]}>
                <View style={[styles.statusDot, { backgroundColor: isActive ? '#10B981' : '#F59E0B' }]} />
                <Text style={[styles.liveCountdownText, { color: isActive ? colors.primary : (isDarkMode ? '#FBBF24' : '#B45309') }]}>
                  {progressPct}% Complete · {timeLeft}s left
                </Text>
              </View>

              <Text style={[styles.timerText, { color: colors.textPrimary }]}>{mm}:{ss}</Text>
              <Text style={[styles.timerLabel, { color: colors.textSecondary }]}>
                {isActive ? 'remaining' : 'paused'}
              </Text>

              <View style={[styles.progressTrack, { backgroundColor: isDarkMode ? '#2D2B3F' : '#EAE6FF' }]}>
                <View style={[styles.progressFill, { width: `${progressPct}%`, backgroundColor: colors.primary }]} />
              </View>

              {config.instructions && config.instructions.length > 0 && (
                <View style={styles.instructionsBox}>
                  <Text style={[styles.instructionStepLabel, { color: colors.primary }]}>
                    STEP {(completedSteps % config.instructions.length) + 1} OF {config.instructions.length}
                  </Text>
                  <Text style={[styles.instructionStepText, { color: colors.textPrimary }]}>
                    {config.instructions[completedSteps % config.instructions.length]}
                  </Text>
                </View>
              )}
            </View>

            {/* ── CONTROLS ROW: Reset | Play/Pause | Finish ── */}
            <View style={styles.controlsRow}>
              <TouchableOpacity
                style={styles.sideControlWrap}
                activeOpacity={0.75}
                onPress={() => resetActivity(false)}
              >
                <View style={[styles.resetCircleBtn, { backgroundColor: colors.surface }]}>
                  <Ionicons name="refresh" size={22} color={colors.textPrimary} />
                </View>
                <Text style={[styles.controlIconBtnLabel, { color: colors.textSecondary }]}>Reset</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.playPauseCircleBtn, { backgroundColor: colors.primary }]}
                activeOpacity={0.85}
                onPress={() => {
                  setIsActive(prev => {
                    const next = !prev;
                    if (next) {
                      feedbackService.medium();
                      feedbackService.playChime('start');
                    } else {
                      feedbackService.light();
                    }
                    return next;
                  });
                }}
              >
                <Ionicons
                  name={isActive ? 'pause' : 'play'}
                  size={28}
                  color="#FFFFFF"
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.sideControlWrap}
                activeOpacity={0.75}
                onPress={() => completeBreak(false)}
              >
                <View style={styles.finishCircleBtn}>
                  <Ionicons name="checkmark" size={24} color="#FFFFFF" />
                </View>
                <Text style={[styles.controlIconBtnLabel, { color: colors.textSecondary }]}>Finish</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F3FF' },

  // Header row
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  headerTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 8,
    gap: 6,
  },
  headerEmoji: {
    fontSize: 19,
  },
  headerTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 17,
    color: '#1A1A2E',
  },
  pointsHeaderPill: {
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  pointsHeaderText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 11.5,
    color: '#6C3AE0',
  },

  // Exercise Media Card
  illustrationArea: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 14,
  },
  photoCard: {
    width: '100%',
    borderRadius: 20,
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#ECEAF8',
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 16,
    elevation: 3,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
  },
  photoTagText: {
    flex: 1,
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12.5,
    color: '#6C3AE0',
  },
  benefitPill: {
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    maxWidth: '48%',
  },
  benefitPillText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 11,
    color: '#6C3AE0',
  },
  mediaClip: {
    width: '100%',
    borderRadius: 14,
    overflow: 'hidden',
  },

  // Bottom
  bottomSection: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 28,
    justifyContent: 'space-between',
  },
  timerWrapper: {
    flex: 1,
    justifyContent: 'space-between',
  },
  timerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ECEAF8',
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 16,
    elevation: 3,
  },
  sideControlWrap: {
    alignItems: 'center',
    gap: 6,
  },
  resetCircleBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1A1A2E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  playPauseCircleBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#6C3AE0',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 6,
  },
  finishCircleBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#00C897',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#00C897',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 3,
  },

  // Completed
  completedBox:   { alignItems: 'center', marginBottom: 28 },
  trophyCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  completedTitle: { fontFamily: 'Poppins-Bold',    fontSize: 28, color: '#1A1A2E', marginBottom: 6 },
  completedSub:   { fontFamily: 'Poppins-Regular', fontSize: 15, color: '#9890B8', marginBottom: 12, textAlign: 'center' },
  earnedSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 12,
  },
  earnedChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  earnedChipText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 13,
  },
  streakBoostCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    width: '100%',
    marginBottom: 4,
  },
  streakBoostText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12.5,
    flexShrink: 1,
  },
  badgePill: {
    backgroundColor: '#F0EDFF',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 12,
  },
  badgePillText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12,
    color: '#6C3AE0',
  },
  pointsText:     { fontFamily: 'Poppins-Bold',    fontSize: 18, color: '#F59E0B' },

  // Timer
  timerBox:   { alignItems: 'center', marginBottom: 20 },
  liveCountdownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 8,
  },
  liveCountdownText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 11.5,
  },
  timerText:  { fontFamily: 'Poppins-Bold',    fontSize: 48, color: '#1A1A2E', lineHeight: 56 },
  timerLabel: { fontFamily: 'Poppins-Regular', fontSize: 14, color: '#9890B8', marginBottom: 10 },
  progressTrack: {
    width: '100%',
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },

  // Instructions guidance box
  instructionsBox: {
    width: '100%',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },
  instructionStepLabel: {
    fontFamily: 'Poppins-Bold',
    fontSize: 11,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  instructionStepText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 13,
    color: '#1A1A2E',
    textAlign: 'center',
    lineHeight: 18,
  },

  // Pulse status badge
  statusPulseBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1.5,
    marginBottom: 8,
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusBadgeText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12,
  },

  // Completed Actions Row
  completedActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    gap: 14,
    width: '100%',
  },
  restartOutlineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#6C3AE0',
    borderRadius: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    gap: 6,
  },
  restartOutlineBtnText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 15,
    color: '#6C3AE0',
  },
  homeBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6C3AE0',
    borderRadius: 16,
    paddingVertical: 14,
    gap: 6,
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  homeBtnText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 15,
    color: '#FFFFFF',
  },

  // Controls Row: Reset | Start/Pause | Finish
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    gap: 16,
    width: '100%',
  },
  controlIconBtn: {
    width: 58,
    height: 58,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  controlIconBtnLabel: {
    fontFamily: 'Poppins-Medium',
    fontSize: 10,
    color: '#6B7280',
  },
  playPauseBtn: {
    flex: 1,
    height: 58,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  playPauseBtnText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 16,
    letterSpacing: 0.3,
  },

  // Finish / Skip button — full width purple
  finishBtn: {
    backgroundColor: '#6C3AE0',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  finishBtnText: { fontFamily: 'Poppins-Bold', fontSize: 17, color: '#FFFFFF' },
});
