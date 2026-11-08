import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { db } from '../config/firebase';
import { AppError } from '../utils/AppError';
import { FieldValue } from 'firebase-admin/firestore';

export const getRewards = async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rewardsSnapshot = await db.collection('rewards')
      .where('isActive', '==', true)
      .orderBy('cost', 'asc')
      .get();
      
    let rewards: any[] = rewardsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    const defaultRewards = [
      { title: 'Free Print Credits (10 Pages)', description: 'Print anywhere on campus for free.', cost: 200, icon: 'printer', category: 'campus', isActive: true },
      { title: '5% Campus Cafe Discount', description: 'Valid at any campus cafe for one purchase.', cost: 300, icon: 'coffee', category: 'campus', isActive: true },
      { title: 'BreakTime Eco Water Bottle', description: 'Pick up an insulated reusable bottle at the student center.', cost: 350, icon: 'bottle-tonic', category: 'wellness', isActive: true },
      { title: 'Gym Day Pass', description: 'One-day access to university fitness centre.', cost: 400, icon: 'dumbbell', category: 'wellness', isActive: true },
      { title: 'Healthy Fuel Snack Box', description: 'Nutritious granola, mixed nuts, and fresh juice pack.', cost: 450, icon: 'food-apple', category: 'wellness', isActive: true },
      { title: 'Library Study Room Priority', description: '2-hour priority booking on any quiet study room.', cost: 500, icon: 'bookshelf', category: 'campus', isActive: true },
      { title: 'Campus Bookstore 15% Off', description: '15% discount on stationery, notebooks, and campus books.', cost: 600, icon: 'book-open-page-variant', category: 'campus', isActive: true },
      { title: 'Headspace Mindfulness (1 Month)', description: 'Guided meditations and deep focus ambient soundscapes.', cost: 750, icon: 'meditation', category: 'digital', isActive: true },
      { title: 'Spotify Premium (1 Month)', description: 'Enjoy ad-free music during study sessions.', cost: 800, icon: 'music-circle', category: 'digital', isActive: true },
      { title: 'Campus Parking Day Pass', description: 'Full-day student parking permit on designated campus lots.', cost: 900, icon: 'car', category: 'campus', isActive: true },
      { title: 'University Merch Voucher', description: '$10 voucher for the university student apparel store.', cost: 1000, icon: 'tshirt-crew', category: 'campus', isActive: true },
      { title: 'Audible Audiobook Credit', description: '1 free audiobook credit to listen while taking walking breaks.', cost: 1200, icon: 'headphones', category: 'digital', isActive: true },
    ];

    const existingTitles = new Set(rewards.map(r => r.title));
    const missingRewards = defaultRewards.filter(r => !existingTitles.has(r.title));

    if (missingRewards.length > 0) {
      const batch = db.batch();
      for (const def of missingRewards) {
        const ref = db.collection('rewards').doc();
        batch.set(ref, { ...def, createdAt: new Date() });
      }
      await batch.commit();
      const freshSnapshot = await db.collection('rewards').where('isActive', '==', true).orderBy('cost', 'asc').get();
      rewards = freshSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }
    res.json({ success: true, data: rewards });
  } catch (err) {
    next(err);
  }
};

export const redeemReward = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { rewardId } = req.body;
    const userId = req.user!.userId;

    await db.runTransaction(async (transaction) => {
      const rewardRef = db.collection('rewards').doc(rewardId);
      const userRef = db.collection('users').doc(userId);

      const [rewardDoc, userDoc] = await Promise.all([
        transaction.get(rewardRef),
        transaction.get(userRef)
      ]);

      if (!rewardDoc.exists) throw new AppError('Reward not found', 404);
      if (!userDoc.exists) throw new AppError('User not found', 404);

      const rewardData = rewardDoc.data()!;
      const userData = userDoc.data()!;

      if (userData.totalPoints < rewardData.cost) {
        throw new AppError('Insufficient points', 400);
      }

      transaction.update(userRef, {
        totalPoints: FieldValue.increment(-rewardData.cost)
      });
      
      // Record the redemption with enough data to display history without a join
      const redemptionRef = db.collection('redemptions').doc();
      transaction.set(redemptionRef, {
        userId,
        rewardId,
        rewardTitle: rewardDoc.data()!.title,
        rewardIcon: rewardDoc.data()!.icon,
        rewardCategory: rewardDoc.data()!.category,
        cost: rewardData.cost,
        redeemedAt: FieldValue.serverTimestamp(),
      });
    });

    res.json({ success: true, message: 'Reward redeemed successfully!' });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/rewards/history
 * Returns the current user's past reward redemptions, newest first.
 */
export const getRedemptionHistory = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;

    const snap = await db.collection('redemptions')
      .where('userId', '==', userId)
      .orderBy('redeemedAt', 'desc')
      .limit(50)
      .get();

    const history = snap.docs.map((doc) => {
      const data = doc.data() as any;
      return {
        id: doc.id,
        ...data,
        redeemedAt: data.redeemedAt?.toDate?.() ?? null,
      };
    });

    res.json({ success: true, data: history });
  } catch (err) {
    next(err);
  }
};
