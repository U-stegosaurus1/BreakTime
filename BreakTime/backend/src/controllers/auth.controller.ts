import { Request, Response, NextFunction } from 'express';
import { db } from '../config/firebase';
import { AppError } from '../utils/AppError';

const ensureUserDocument = async ({
  userId,
  email,
  fullName,
  university,
}: {
  userId: string;
  email: string;
  fullName?: string;
  university?: string | null;
}) => {
  const userRef = db.collection('users').doc(userId);
  const existing = await userRef.get();

  if (existing.exists) {
    await userRef.update({ lastActiveDate: new Date() });
    return userRef;
  }

  await userRef.set({
    email,
    fullName: fullName || email.split('@')[0],
    university: university || null,
    level: 1,
    xp: 0,
    totalPoints: 0,
    currentStreak: 0,
    longestStreak: 0,
    createdAt: new Date(),
    lastActiveDate: new Date(),
    firebaseUid: userId,
  });

  await db.collection('settings').doc(userId).set({
    userId,
    notificationsEnabled: true,
    dailyReminderTime: '09:00',
    theme: 'light',
    privacyLevel: 'public',
  });

  const goalsRef = db.collection('goals');
  const batch = db.batch();
  const goalTemplates = [
    { userId, type: 'steps', targetValue: 2000, unit: 'steps', isActive: true, createdAt: new Date() },
    { userId, type: 'active_minutes', targetValue: 15, unit: 'minutes', isActive: true, createdAt: new Date() },
    { userId, type: 'breaks', targetValue: 3, unit: 'breaks', isActive: true, createdAt: new Date() },
    { userId, type: 'water', targetValue: 2000, unit: 'ml', isActive: true, createdAt: new Date() },
  ];

  goalTemplates.forEach((goal) => { batch.set(goalsRef.doc(), goal); });
  await batch.commit();

  return userRef;
};

export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, fullName, university, firebaseUid } = req.body;

    if (!email || !fullName) {
      throw new AppError('Email and full name are required', 400);
    }

    const usersRef = db.collection('users');
    const uid = firebaseUid || (await usersRef.where('email', '==', email).limit(1).get()).docs[0]?.id;

    if (!uid) {
      throw new AppError('Firebase UID is required for registration', 400);
    }

    const existing = await usersRef.doc(uid).get();
    if (existing.exists) {
      res.status(200).json({
        success: true,
        data: {
          user: { id: uid, email, fullName, university },
        },
      });
      return;
    }

    await ensureUserDocument({ userId: uid, email, fullName, university });

    res.status(201).json({
      success: true,
      data: {
        user: { id: uid, email, fullName, university },
      },
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = (req as any).user?.userId;
    const email = (req as any).user?.email;
    const firebaseUid = (req as any).user?.firebaseUid;

    if (userId && email && firebaseUid) {
      await ensureUserDocument({
        userId: firebaseUid,
        email,
        fullName: email.split('@')[0],
      });

      await db.collection('users').doc(userId).update({
        lastActiveDate: new Date(),
      });
    }

    res.json({ success: true, message: 'Login synced successfully' });
  } catch (err) {
    next(err);
  }
};

export const refresh = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  res.json({ success: true });
};

export const logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  res.json({ success: true, message: 'Logged out successfully' });
};

export const forgotPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  res.json({ success: true, message: 'Password recovery handled by Firebase' });
};
