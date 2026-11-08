import { db } from '../config/firebase';
import { FieldValue } from 'firebase-admin/firestore';

/**
 * Snapshot of user data needed to evaluate badge conditions.
 */
export interface UserSnapshot {
  totalPoints: number;
  currentStreak: number;
  xp: number;
}

/**
 * Supported badge requirement keys — must match what's seeded in Firestore.
 */
const BADGE_REQUIREMENTS = [
  'first_activity',
  'streak_3',
  'streak_7',
  'streak_14',
  'streak_30',
  'early_bird',
  'night_owl',
  'weekend_warrior',
  'activities_10',
  'activities_50',
  'points_1000',
  'points_5000',
  'points_10000',
] as const;

type BadgeRequirement = (typeof BADGE_REQUIREMENTS)[number];

/**
 * Evaluates whether the user meets the condition for a given badge requirement.
 */
function meetsCondition(
  requirement: BadgeRequirement,
  userData: UserSnapshot,
  context: BadgeCheckContext
): boolean {
  switch (requirement) {
    case 'first_activity':
      return context.activityCount >= 1;

    case 'streak_3':
      return userData.currentStreak >= 3;

    case 'streak_7':
      return userData.currentStreak >= 7;

    case 'streak_14':
      return userData.currentStreak >= 14;

    case 'streak_30':
      return userData.currentStreak >= 30;

    case 'early_bird':
      return context.isBeforeNineAM;

    case 'night_owl':
      return context.isAfterNinePM;

    case 'weekend_warrior':
      return context.isWeekend;

    case 'activities_10':
      return context.activityCount >= 10;

    case 'activities_50':
      return context.activityCount >= 50;

    case 'points_1000':
      return userData.totalPoints >= 1000;

    case 'points_5000':
      return userData.totalPoints >= 5000;

    case 'points_10000':
      return userData.totalPoints >= 10000;

    default:
      return false;
  }
}

export interface BadgeCheckContext {
  /** Total activity logs for this user (including the one just logged). */
  activityCount: number;
  /** Whether the activity was logged before 9:00 AM local-ish server time. */
  isBeforeNineAM: boolean;
  /** Whether the activity was logged after 9:00 PM local server time. */
  isAfterNinePM: boolean;
  /** Whether the activity was logged on Saturday or Sunday. */
  isWeekend: boolean;
}

/**
 * Checks all badges and awards any newly earned ones to the user.
 * Safe to call multiple times — uses a unique([userId, badgeId]) pattern to
 * avoid duplicate awards.
 *
 * @returns array of badge names that were freshly awarded this call.
 */
export async function checkAndAwardBadges(
  userId: string,
  userData: UserSnapshot,
  context: BadgeCheckContext
): Promise<string[]> {
  // 1. Fetch all defined badges
  const allBadgesSnap = await db.collection('badges').get();
  if (allBadgesSnap.empty) return [];

  // 2. Fetch badges already earned by this user
  const earnedSnap = await db.collection('userBadges')
    .where('userId', '==', userId)
    .get();
  const earnedBadgeIds = new Set(earnedSnap.docs.map((d) => d.data().badgeId));

  // 3. Evaluate each badge
  const newlyEarned: string[] = [];
  const batch = db.batch();
  let hasWrites = false;

  for (const badgeDoc of allBadgesSnap.docs) {
    const badge = badgeDoc.data();
    const badgeId = badgeDoc.id;

    // Skip already-earned
    if (earnedBadgeIds.has(badgeId)) continue;

    // Only evaluate known requirement keys
    const req = badge.requirement as BadgeRequirement;
    if (!BADGE_REQUIREMENTS.includes(req)) continue;

    if (meetsCondition(req, userData, context)) {
      const userBadgeRef = db.collection('userBadges').doc();
      batch.set(userBadgeRef, {
        userId,
        badgeId,
        earnedAt: FieldValue.serverTimestamp(),
      });
      newlyEarned.push(badge.name as string);
      hasWrites = true;
    }
  }

  if (hasWrites) {
    await batch.commit();
  }

  return newlyEarned;
}
