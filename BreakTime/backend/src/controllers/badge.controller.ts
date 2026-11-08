import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { db } from '../config/firebase';

export const getAllBadges = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    
    // Fetch all badges
    const allBadgesSnapshot = await db.collection('badges').orderBy('requirementValue', 'asc').get();
    let allBadges: any[] = allBadgesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    const defaultBadges = [
      { name: 'Starter', description: 'Earned on first activity logged', requirement: 'first_activity', requirementValue: 10, icon: 'starter', color: '#6C3AE0' },
      { name: '3 Day Kickstart', description: 'Maintain a 3-day streak', requirement: 'streak_3', requirementValue: 3, icon: 'streak_3', color: '#10B981' },
      { name: '7 Day Streak', description: 'Maintain a 7-day streak', requirement: 'streak_7', requirementValue: 7, icon: 'streak', color: '#00C897' },
      { name: '14 Day Streak', description: 'Maintain a 14-day streak', requirement: 'streak_14', requirementValue: 14, icon: 'streak_14', color: '#3B82F6' },
      { name: '30 Day Streak', description: 'Maintain a 30-day streak', requirement: 'streak_30', requirementValue: 30, icon: 'streak_30', color: '#8B5CF6' },
      { name: 'Early Bird', description: 'Log an activity before 9 AM', requirement: 'early_bird', requirementValue: 50, icon: 'early_bird', color: '#F59E0B' },
      { name: 'Night Owl', description: 'Log a break session after 9 PM', requirement: 'night_owl', requirementValue: 50, icon: 'night_owl', color: '#6366F1' },
      { name: 'Weekend Warrior', description: 'Keep your momentum on weekends', requirement: 'weekend_warrior', requirementValue: 50, icon: 'weekend_warrior', color: '#EC4899' },
      { name: 'Active Learner', description: 'Log 10 total break sessions', requirement: 'activities_10', requirementValue: 10, icon: 'activities_10', color: '#06B6D4' },
      { name: 'Break Master', description: 'Log 50 total break sessions', requirement: 'activities_50', requirementValue: 50, icon: 'activities_50', color: '#8B5CF6' },
      { name: 'Marathon', description: 'Reach 1,000 total points', requirement: 'points_1000', requirementValue: 1000, icon: 'marathon', color: '#EF4444' },
      { name: 'High Achiever', description: 'Reach 5,000 total points', requirement: 'points_5000', requirementValue: 5000, icon: 'points_5000', color: '#F59E0B' },
    ];

    const existingReqs = new Set(allBadges.map(b => b.requirement));
    const missingBadges = defaultBadges.filter(b => !existingReqs.has(b.requirement));

    if (missingBadges.length > 0) {
      const batch = db.batch();
      for (const def of missingBadges) {
        const ref = db.collection('badges').doc();
        batch.set(ref, { ...def, createdAt: new Date() });
      }
      await batch.commit();
      const freshSnapshot = await db.collection('badges').orderBy('requirementValue', 'asc').get();
      allBadges = freshSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }

    // Fetch earned badges for this user
    const earnedSnapshot = await db.collection('userBadges').where('userId', '==', userId).get();
    const earned = earnedSnapshot.docs.map(doc => doc.data());

    const earnedMap = new Map(earned.map(e => [e.badgeId, e.earnedAt]));
    
    const result = allBadges.map(b => ({
      ...b,
      earned: earnedMap.has(b.id),
      earnedAt: earnedMap.get(b.id) || null,
    }));
    
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

export const getUserBadges = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const userBadgesSnapshot = await db.collection('userBadges')
      .where('userId', '==', userId)
      .orderBy('earnedAt', 'desc')
      .get();
      
    const badges = await Promise.all(userBadgesSnapshot.docs.map(async doc => {
      const data = doc.data();
      const badgeDoc = await db.collection('badges').doc(data.badgeId).get();
      return {
        id: doc.id,
        ...data,
        badge: badgeDoc.exists ? { id: badgeDoc.id, ...badgeDoc.data() } : null
      };
    }));

    res.json({ success: true, data: badges });
  } catch (err) {
    next(err);
  }
};
