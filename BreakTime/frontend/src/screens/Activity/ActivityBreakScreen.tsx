import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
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
import { getExercisePhoto } from '../../constants/exercisePhotos';
import { feedbackService } from '../../services/feedbackService';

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

  // Reset / Restart function
  const resetActivity = (autoStart = true) => {
    feedbackService.medium();
    setTimeLeft(config.duration);
    setIsFinished(false);
    setIsActive(autoStart);
    setRewardMessage('');
    setBadgeMessage('');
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

    try {
      await activityApi.log({
        activityType: backendActivityType,
        value,
        unit,
        durationMinutes: Math.max(1, Math.round(config.duration / 60)),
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

  const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const ss = String(timeLeft % 60).padStart(2, '0');

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ── HEADER: back arrow | title | progress ring ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={22} color="#1A1A2E" />
        </TouchableOpacity>

        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerEmoji}>{config.emoji}</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>{config.title}</Text>
        </View>

        {/* Circular step counter */}
        <ProgressRing done={displayDone} total={totalSteps} />
      </View>

      {/* ── EXERCISE PHOTO & GUIDED DEMONSTRATION AREA ── */}
      <View style={styles.illustrationArea}>
        <Animated.View
          style={[
            styles.photoCard,
            {
              backgroundColor: '#FFFFFF',
              borderColor: config.color,
              transform: [{ translateY: bounceAnim }],
            },
          ]}
        >
          <Image
            source={getExercisePhoto(exercise.id)}
            style={styles.photoImage}
            resizeMode="contain"
          />
          <View style={[styles.photoTag, { backgroundColor: config.color }]}>
            <Text style={styles.photoTagText}>#{exercise.number || '•'} {config.title}</Text>
          </View>
        </Animated.View>

        {exercise.mainBenefit ? (
          <View style={[styles.benefitPill, { backgroundColor: config.bgColor }]}>
            <Text style={[styles.benefitPillText, { color: config.color }]}>
              ✨ {exercise.mainBenefit}
            </Text>
          </View>
        ) : null}
      </View>

      {/* ── BOTTOM SECTION: Timer, Pulse, Controls ── */}
      <View style={styles.bottomSection}>
        {isFinished ? (
          /* ── Completed: "Great Job!" ── */
          <View style={styles.completedBox}>
            <Text style={styles.completedTitle}>Great Job!</Text>
            <Text style={styles.completedSub}>{rewardMessage || 'You completed this break.'}</Text>
            <View style={styles.badgePill}>
              <Text style={styles.badgePillText}>{badgeMessage || `+ ${config.points} Points`}</Text>
            </View>
            <Text style={styles.pointsText}>+ {config.points} Points</Text>

            {/* Restart or Back buttons */}
            <View style={styles.completedActionsRow}>
              <TouchableOpacity
                style={styles.restartOutlineBtn}
                activeOpacity={0.8}
                onPress={() => resetActivity(true)}
              >
                <Ionicons name="reload" size={18} color="#6C3AE0" />
                <Text style={styles.restartOutlineBtnText}>Restart</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.homeBtn}
                activeOpacity={0.85}
                onPress={() => navigation.navigate('Main')}
              >
                <Ionicons name="home" size={18} color="#FFFFFF" />
                <Text style={styles.homeBtnText}>Back to Home</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          /* ── In-progress: timer & pulse guidance ── */
          <View style={styles.timerBox}>
            {/* Status Pulse Pill */}
            <Animated.View
              style={[
                styles.statusPulseBadge,
                {
                  backgroundColor: isActive ? '#ECFDF5' : '#FFFBEB',
                  borderColor: isActive ? '#10B981' : '#F59E0B',
                  transform: [{ scale: isActive ? pulseAnim : 1 }],
                },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: isActive ? '#10B981' : '#F59E0B' },
                ]}
              />
              <Text
                style={[
                  styles.statusBadgeText,
                  { color: isActive ? '#065F46' : '#92400E' },
                ]}
              >
                {isActive ? 'Pulsing • Counting Down' : 'Timer Paused'}
              </Text>
            </Animated.View>

            {/* Countdown display */}
            <Text style={styles.timerText}>{mm}:{ss}</Text>
            <Text style={styles.timerLabel}>remaining</Text>

            {config.instructions && config.instructions.length > 0 && (
              <View style={[styles.instructionsBox, { backgroundColor: config.bgColor }]}>
                <Text style={[styles.instructionStepLabel, { color: config.color }]}>
                  Step {(completedSteps % config.instructions.length) + 1} of {config.instructions.length}
                </Text>
                <Text style={styles.instructionStepText}>
                  {config.instructions[completedSteps % config.instructions.length]}
                </Text>
              </View>
            )}

            {/* ── CONTROLS ROW: Reset | Start/Pause | Skip ── */}
            <View style={styles.controlsRow}>
              {/* Reset / Restart Button */}
              <TouchableOpacity
                style={styles.controlIconBtn}
                activeOpacity={0.7}
                onPress={() => resetActivity(false)}
              >
                <Ionicons name="refresh" size={22} color="#6B7280" />
                <Text style={styles.controlIconBtnLabel}>Reset</Text>
              </TouchableOpacity>

              {/* Start / Pause Main Button */}
              <TouchableOpacity
                style={[
                  styles.playPauseBtn,
                  { backgroundColor: isActive ? '#F3F0FF' : '#6C3AE0' },
                ]}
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
                  size={26}
                  color={isActive ? '#6C3AE0' : '#FFFFFF'}
                />
                <Text
                  style={[
                    styles.playPauseBtnText,
                    { color: isActive ? '#6C3AE0' : '#FFFFFF' },
                  ]}
                >
                  {isActive ? 'Pause' : 'Start'}
                </Text>
              </TouchableOpacity>

              {/* Finish / Done Early Button */}
              <TouchableOpacity
                style={styles.controlIconBtn}
                activeOpacity={0.7}
                onPress={() => completeBreak(false)}
              >
                <Ionicons name="checkmark-done" size={22} color="#6B7280" />
                <Text style={styles.controlIconBtnLabel}>Finish</Text>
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
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },

  // Header row
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 4,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: '#F5F3FF',
    alignItems: 'center', justifyContent: 'center',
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
    fontSize: 20,
  },
  headerTitle: {
    fontFamily: 'Poppins-Bold', fontSize: 17, color: '#1A1A2E',
  },

  // Illustration
  illustrationArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 16,
  },
  photoCard: {
    width: width * 0.82,
    height: width * 0.72,
    maxHeight: 280,
    borderRadius: 24,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#1A1A2E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
    position: 'relative',
    backgroundColor: '#FFFFFF',
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  photoTag: {
    position: 'absolute',
    bottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  photoTagText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 12,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  benefitPill: {
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
  },
  benefitPillText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 12.5,
  },

  // Bottom
  bottomSection: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },

  // Completed
  completedBox:   { alignItems: 'center', marginBottom: 28 },
  completedTitle: { fontFamily: 'Poppins-Bold',    fontSize: 28, color: '#1A1A2E', marginBottom: 6 },
  completedSub:   { fontFamily: 'Poppins-Regular', fontSize: 15, color: '#9890B8', marginBottom: 10, textAlign: 'center' },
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
  timerText:  { fontFamily: 'Poppins-Bold',    fontSize: 48, color: '#1A1A2E', lineHeight: 56 },
  timerLabel: { fontFamily: 'Poppins-Regular', fontSize: 14, color: '#9890B8', marginBottom: 12 },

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
