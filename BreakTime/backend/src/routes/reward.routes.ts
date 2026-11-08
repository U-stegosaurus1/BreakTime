import { Router } from 'express';
import { getRewards, redeemReward, getRedemptionHistory } from '../controllers/reward.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();
router.use(authenticate);

router.get('/', getRewards);
router.get('/history', getRedemptionHistory);
router.post('/redeem', redeemReward);

export default router;
