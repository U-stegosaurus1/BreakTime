import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { db } from '../config/firebase';
import { AppError } from '../utils/AppError';
import { FieldValue } from 'firebase-admin/firestore';
import { checkAndAwardBadges } from '../utils/badgeEngine';

const POINTS_MAP: Record<string, number> = {
  steps: 0.01,
  active_minutes: 2,
  stretch: 3,
  breaks: 10,
  water: 0.005,
};

const XP_PER_POINT = 1.2;

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

/** Returns midnight (00:00:00.000) of a given date. */
function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Returns midnight of the previous day. */
function yesterday(date: Date): Date {
  const d = startOfDay(date);
  d.setDate(d.getDate() - 1);
  return d;
}

/**
 * Computes the new streak values given the user's previous lastActiveDate.
 *
 * Rules:
 *  - lastActiveDate is today → already logged today, streak unchanged.
 *  - lastActiveDate is yesterday → consecutive day, streak + 1.
 *  - lastActiveDate is anything else (null or older) → streak resets to 1.
 *
 * @returns { newStreak, newLongestStreak, streakChanged }
 */
function computeStreak(
  lastActiveDate: Date | null,
  currentStreak: number,
  longestStreak: number,
  now: Date
): { newStreak: number; newLongestStreak: number; streakChanged: boolean } {
  const todayStart = startOfDay(now).getTime();
  const yesterdayStart = yesterday(now).getTime();

  if (lastActiveDate) {
    const lastStart = startOfDay(lastActiveDate).getTime();

    if (lastStart === todayStart) {
      // Already logged today — no change
      return { newStreak: currentStreak, newLongestStreak: longestStreak, streakChanged: false };
    }

    if (lastStart === yesterdayStart) {
      // Consecutive day — increment
      const newStreak = currentStreak + 1;
      const newLongestStreak = Math.max(longestStreak, newStreak);
      return { newStreak, newLongestStreak, streakChanged: true };
    }
  }

  // Streak broken (or first ever activity) — reset to 1
  const newStreak = 1;
  const newLongestStreak = Math.max(longestStreak, newStreak);
  return { newStreak, newLongestStreak, streakChanged: true };
}

// ─────────────────────────────────────────────
// Controllers
// ─────────────────────────────────────────────

export const logActivity = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { activityType, value, unit, metadata } = req.body;
    const userId = req.user!.userId;
    const now = new Date();

    if (!activityType || value === undefined || value === null) {
      throw new AppError('activityType and value are required', 400);
    }

    const multiplier = POINTS_MAP[activityType] || 1;
    const pointsEarned = metadata?.pointsEarned
      ? Number(metadata.pointsEarned)
      : Math.round(value * multiplier);
    const xpGained = Math.round(pointsEarned * XP_PER_POINT);
    let newLevel = 1;
    let finalStreak = 0;
    let finalPoints = 0;

    const newLogRef = db.collection('activityLogs').doc();

    await db.runTransaction(async (transaction) => {
      // ── 1. Read user ──────────────────────────────────────────────
      const userRef = db.collection('users').doc(userId);
      const userDoc = await transaction.get(userRef);
      if (!userDoc.exists) throw new AppError('User not found', 404);

      const userData = userDoc.data()!;
      const newXP = (userData.xp || 0) + xpGained;
      newLevel = Math.floor(newXP / 500) + 1;

      // ── 2. Compute streak ─────────────────────────────────────────
      const lastActive: Date | null = userData.lastActiveDate?.toDate?.() ?? null;
      const { newStreak, newLongestStreak } = computeStreak(
        lastActive,
        userData.currentStreak || 0,
        userData.longestStreak || 0,
        now
      );
      finalStreak = newStreak;

      // ── 3. Write activity log ─────────────────────────────────────
      transaction.set(newLogRef, {
        userId,
        activityType,
        value,
        unit: unit || '',
        pointsEarned,
        metadata: metadata || null,
        loggedAt: FieldValue.serverTimestamp(),
      });

      // ── 4. Update challenge progress ──────────────────────────────
      let extraPointsFromChallenges = 0;

      const challengesSnapshot = await transaction.get(
        db.collection('challengeProgress')
          .where('userId', '==', userId)
          .where('isCompleted', '==', false)
          .where('expiresAt', '>', now)
      );

      for (const cpDoc of challengesSnapshot.docs) {
        const cpData = cpDoc.data();
        const challengeDoc = await transaction.get(
          db.collection('challenges').doc(cpData.challengeId)
        );
        if (challengeDoc.exists) {
          const challengeData = challengeDoc.data()!;
          if (
            challengeData.category === activityType ||
            (activityType === 'breaks' && challengeData.category === 'breaks')
          ) {
            const newValue = cpData.currentValue + value;
            const isCompleted = newValue >= challengeData.targetValue;

            transaction.update(cpDoc.ref, {
              currentValue: Math.min(newValue, challengeData.targetValue),
              isCompleted,
              completedAt: isCompleted ? FieldValue.serverTimestamp() : null,
            });

            if (isCompleted) {
              extraPointsFromChallenges += challengeData.points;
            }
          }
        }
      }

      finalPoints = (userData.totalPoints || 0) + pointsEarned + extraPointsFromChallenges;

      // ── 5. Update user (stats + streak) ───────────────────────────
      transaction.update(userRef, {
        totalPoints: FieldValue.increment(pointsEarned + extraPointsFromChallenges),
        xp: newXP,
        level: newLevel,
        currentStreak: newStreak,
        longestStreak: newLongestStreak,
        lastActiveDate: FieldValue.serverTimestamp(),
      });
    });

    // ── 6. Award badges (outside transaction — idempotent) ─────────
    // Fetch activity count to evaluate first_activity badge
    const activityCountSnap = await db
      .collection('activityLogs')
      .where('userId', '==', userId)
      .get();
    const activityCount = activityCountSnap.size;

    const isBeforeNineAM = now.getHours() < 9;
    const isAfterNinePM = now.getHours() >= 21;
    const dayOfWeek = now.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    const newBadges = await checkAndAwardBadges(
      userId,
      {
        totalPoints: finalPoints,
        currentStreak: finalStreak,
        xp: 0, // not needed for current badge conditions
      },
      { activityCount, isBeforeNineAM, isAfterNinePM, isWeekend }
    );

    res.status(201).json({
      success: true,
      data: {
        logId: newLogRef.id,
        pointsEarned,
        xpGained,
        newLevel,
        currentStreak: finalStreak,
        newBadges,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getActivityHistory = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { days = 7 } = req.query;
    const since = new Date();
    since.setDate(since.getDate() - Number(days));

    const logsSnapshot = await db
      .collection('activityLogs')
      .where('userId', '==', req.user!.userId)
      .where('loggedAt', '>=', since)
      .orderBy('loggedAt', 'desc')
      .get();

    const logs = logsSnapshot.docs.map((doc) => {
      const data = doc.data() as any;
      return {
        id: doc.id,
        ...data,
        loggedAt: data.loggedAt?.toDate?.() ?? null,
      };
    });

    res.json({ success: true, data: logs });
  } catch (err) {
    next(err);
  }
};

export const getTodaySummary = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const logsSnapshot = await db
      .collection('activityLogs')
      .where('userId', '==', userId)
      .where('loggedAt', '>=', today)
      .get();

    const summary = logsSnapshot.docs.reduce((acc, doc) => {
      const log = doc.data();
      if (!acc[log.activityType]) acc[log.activityType] = 0;
      acc[log.activityType] += log.value;
      return acc;
    }, {} as Record<string, number>);

    const goalsSnapshot = await db
      .collection('goals')
      .where('userId', '==', userId)
      .where('isActive', '==', true)
      .get();

    const goalsWithProgress = goalsSnapshot.docs.map((doc) => {
      const g = doc.data();
      return {
        id: doc.id,
        ...g,
        currentValue: summary[g.type] || 0,
        percentage: Math.min(
          Math.round(((summary[g.type] || 0) / g.targetValue) * 100),
          100
        ),
      };
    });

    res.json({ success: true, data: { summary, goals: goalsWithProgress } });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/activities/stats?period=week|month|year
 *
 * Returns activity breakdown grouped by day for the given period,
 * plus aggregate totals. This endpoint is called by the frontend
 * via activityApi.getStats().
 */
export const getActivityStats = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { period = 'week' } = req.query;

    const now = new Date();
    let since = new Date();
    if (period === 'week') since.setDate(now.getDate() - 7);
    else if (period === 'month') since.setMonth(now.getMonth() - 1);
    else since.setFullYear(now.getFullYear() - 1);

    const logsSnapshot = await db
      .collection('activityLogs')
      .where('userId', '==', userId)
      .where('loggedAt', '>=', since)
      .orderBy('loggedAt', 'asc')
      .get();

    const logs = logsSnapshot.docs.map((doc) => {
      const data = doc.data() as any;
      return {
        id: doc.id,
        ...data,
        loggedAt: data.loggedAt?.toDate?.() ?? new Date(),
      };
    });

    // Group totals by day
    const byDay: Record<string, Record<string, number>> = {};
    for (const log of logs) {
      const day = log.loggedAt.toISOString().split('T')[0];
      if (!byDay[day]) byDay[day] = {};
      byDay[day][log.activityType] = (byDay[day][log.activityType] || 0) + log.value;
    }

    const totalSteps = logs.filter((l) => l.activityType === 'steps').reduce((a, l) => a + l.value, 0);
    const totalActiveMinutes = logs.filter((l) => l.activityType === 'active_minutes').reduce((a, l) => a + l.value, 0);
    const totalBreaks = logs.filter((l) => l.activityType === 'breaks').reduce((a, l) => a + l.value, 0);
    const totalCalories = Math.round(totalSteps * 0.04 + totalActiveMinutes * 5);
    const totalPointsEarned = logs.reduce((a, l) => a + (l.pointsEarned || 0), 0);

    res.json({
      success: true,
      data: {
        period,
        overview: { totalSteps, totalActiveMinutes, totalBreaks, totalCalories, totalPointsEarned },
        byDay,
      },
    });
  } catch (err) {
    next(err);
  }
};
