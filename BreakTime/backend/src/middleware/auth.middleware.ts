import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';
import { firebaseAdmin, db } from '../config/firebase';

export interface AuthRequest extends Request {
  user?: { userId: string; email: string; firebaseUid: string };
}

export const authenticate = async (req: AuthRequest, _res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('No token provided', 401);
    }
    const token = authHeader.split(' ')[1];

    // Verify Firebase ID Token
    const decoded = await firebaseAdmin.auth().verifyIdToken(token);
    const email = decoded.email || '';
    const uid = decoded.uid;

    // 1. Direct lookup by Firebase UID doc ID
    const userRef = db.collection('users').doc(uid);
    const directDoc = await userRef.get();

    if (directDoc.exists) {
      req.user = { userId: uid, email, firebaseUid: uid };
      return next();
    }

    // 2. Fallback lookup by email
    const usersSnapshot = await db.collection('users')
      .where('email', '==', email)
      .limit(1)
      .get();

    if (!usersSnapshot.empty) {
      const userDoc = usersSnapshot.docs[0];
      req.user = { userId: userDoc.id, email, firebaseUid: uid };
      return next();
    }

    // 3. Auto-provision Firestore user doc for valid Firebase user
    const fullName = (decoded as any).name || email.split('@')[0] || 'User';
    await userRef.set({
      email,
      fullName,
      level: 1,
      xp: 0,
      totalPoints: 0,
      currentStreak: 0,
      longestStreak: 0,
      createdAt: new Date(),
      lastActiveDate: new Date(),
      firebaseUid: uid,
    });

    req.user = { userId: uid, email, firebaseUid: uid };
    next();
  } catch (error: any) {
    if (error.statusCode) return next(error);
    next(new AppError('Invalid or expired token', 401));
  }
};
