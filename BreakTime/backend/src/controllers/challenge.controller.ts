import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { db } from '../config/firebase';
import { FieldValue } from 'firebase-admin/firestore';

export const getChallenges = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { type = 'daily' } = req.query;
    const userId = req.user!.userId;

    const challengesSnapshot = await db.collection('challenges')
      .where('type', '==', String(type))
      .where('isActive', '==', true)
      .get();
      
    let challenges = challengesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    if (challenges.length === 0) {
      const defaults = [
        { title: 'Complete 3 Activity Breaks', description: 'Take 3 breaks today', type: 'daily', category: 'breaks', targetValue: 3, unit: 'break', points: 30, isActive: true },
        { title: 'Walk 2,000 Steps', description: 'Walk at least 2,000 steps', type: 'daily', category: 'steps', targetValue: 2000, unit: 'steps', points: 20, isActive: true },
        { title: 'Stretch for 5 Minutes', description: 'Take a stretching session', type: 'daily', category: 'stretch', targetValue: 5, unit: 'min', points: 15, isActive: true },
        { title: 'Walk 15,000 Steps', description: 'Walk 15,000 steps this week', type: 'weekly', category: 'steps', targetValue: 15000, unit: 'steps', points: 50, isActive: true },
        { title: 'Complete 15 Breaks', description: 'Take 15 breaks this week', type: 'weekly', category: 'breaks', targetValue: 15, unit: 'break', points: 60, isActive: true },
        { title: 'Drink 14 Glasses of Water', description: 'Stay hydrated this week', type: 'weekly', category: 'water', targetValue: 14, unit: 'ml', points: 40, isActive: true },
      ];

      const batch = db.batch();
      for (const def of defaults) {
        const ref = db.collection('challenges').doc();
        batch.set(ref, { ...def, createdAt: new Date() });
      }
      await batch.commit();

      const freshSnapshot = await db.collection('challenges')
        .where('type', '==', String(type))
        .where('isActive', '==', true)
        .get();
      challenges = freshSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }

    const now = new Date();
    // Get today's start for daily, week start for weekly
    const periodStart = new Date();
    if (type === 'daily') {
      periodStart.setHours(0, 0, 0, 0);
    } else if (type === 'weekly') {
      const day = periodStart.getDay();
      periodStart.setDate(periodStart.getDate() - day);
      periodStart.setHours(0, 0, 0, 0);
    }

    const progressRecordsSnapshot = await db.collection('challengeProgress')
      .where('userId', '==', userId)
      .where('startedAt', '>=', periodStart)
      .get();

    const progressRecords = progressRecordsSnapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }));
    // Filter to only the challenges we care about (in case there are other types fetched)
    const relevantProgress = progressRecords.filter(p => challenges.some(c => c.id === p.challengeId));
    
    const progressMap = new Map(relevantProgress.map(p => [p.challengeId, p]));

    // Create progress records for challenges that don't have one
    const periodEnd = new Date(periodStart);
    if (type === 'daily') periodEnd.setDate(periodEnd.getDate() + 1);
    else if (type === 'weekly') periodEnd.setDate(periodEnd.getDate() + 7);

    const toCreate = challenges.filter(c => !progressMap.has(c.id));
    if (toCreate.length > 0) {
      const batch = db.batch();
      toCreate.forEach(c => {
        const newRef = db.collection('challengeProgress').doc();
        const data = {
          userId,
          challengeId: c.id,
          currentValue: 0,
          isCompleted: false,
          startedAt: periodStart,
          expiresAt: periodEnd,
        };
        batch.set(newRef, data);
        progressMap.set(c.id, { id: newRef.id, ...data });
      });
      await batch.commit();
    }

    const result = challenges.map((c: any) => {
      const p: any = progressMap.get(c.id) || null;
      return {
        ...c,
        progress: p,
        percentage: p ? Math.min(Math.round((p.currentValue / c.targetValue) * 100), 100) : 0,
      };
    });

    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

export const getUserChallengeHistory = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const historySnapshot = await db.collection('challengeProgress')
      .where('userId', '==', req.user!.userId)
      .where('isCompleted', '==', true)
      .orderBy('completedAt', 'desc')
      .limit(20)
      .get();
      
    const history = await Promise.all(historySnapshot.docs.map(async doc => {
      const data = doc.data();
      const challengeDoc = await db.collection('challenges').doc(data.challengeId).get();
      return {
        id: doc.id,
        ...data,
        challenge: challengeDoc.exists ? { id: challengeDoc.id, ...challengeDoc.data() } : null
      };
    }));
    
    res.json({ success: true, data: history });
  } catch (err) {
    next(err);
  }
};
